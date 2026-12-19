import { pool } from "../config/db.js";
import { getTodayIso } from "./waitTimeService.js";

function computeCrowdLevel(waitingCount, lowMax, medMax) {
  if (waitingCount <= lowMax) return "LOW";
  if (waitingCount <= medMax) return "MEDIUM";
  return "HIGH";
}

export async function getAdminOverview() {
  const today = getTodayIso();

  const [[patientCount]] = await pool.query(
    "SELECT COUNT(*) AS total FROM patients"
  );
  const [[todayAppts]] = await pool.query(
    "SELECT COUNT(*) AS total FROM appointments WHERE appointment_date = ?",
    [today]
  );
  const [[tokenStats]] = await pool.query(
    `SELECT
       COUNT(*) AS total_tokens,
       SUM(CASE WHEN status IN ('waiting', 'called') THEN 1 ELSE 0 END) AS waiting_now,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_today,
       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_today,
       SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) AS noshow_today,
       AVG(CASE WHEN started_at IS NOT NULL THEN TIMESTAMPDIFF(MINUTE, created_at, started_at) END) AS avg_wait_min
     FROM queue_tokens
     WHERE token_date = ?`,
    [today]
  );

  return {
    date: today,
    totalPatients: Number(patientCount?.total || 0),
    todaysAppointments: Number(todayAppts?.total || 0),
    totalTokensToday: Number(tokenStats?.total_tokens || 0),
    waitingNow: Number(tokenStats?.waiting_now || 0),
    completedToday: Number(tokenStats?.completed_today || 0),
    cancelledToday: Number(tokenStats?.cancelled_today || 0),
    noShowToday: Number(tokenStats?.noshow_today || 0),
    avgWaitMinutes:
      tokenStats?.avg_wait_min != null
        ? Math.round(Number(tokenStats.avg_wait_min))
        : 0,
  };
}

export async function getCrowdHeatmap() {
  const today = getTodayIso();

  const [rows] = await pool.query(
    `SELECT
       d.id, d.name, d.code, d.location_wing,
       d.avg_consultation_minutes, d.low_crowd_max, d.medium_crowd_max,
       (SELECT COUNT(*) FROM queue_tokens qt
        WHERE qt.department_id = d.id AND qt.token_date = ?
          AND qt.status IN ('waiting', 'called')) AS waiting_count,
       (SELECT COUNT(*) FROM queue_tokens qt
        WHERE qt.department_id = d.id AND qt.token_date = ?
          AND qt.status = 'in_consultation') AS in_consultation_count,
       (SELECT COUNT(*) FROM doctors doc
        JOIN users u ON u.id = doc.user_id
        WHERE doc.department_id = d.id AND u.is_active = 1
          AND doc.availability_status IN ('available', 'busy')) AS active_doctors,
       (SELECT AVG(qt.estimated_wait_max) FROM queue_tokens qt
        WHERE qt.department_id = d.id AND qt.token_date = ?
          AND qt.status IN ('waiting', 'called')) AS avg_est_wait_max
     FROM departments d
     WHERE d.is_active = 1
     ORDER BY d.name ASC`,
    [today, today, today]
  );

  const departments = rows.map((r) => {
    const waiting = Number(r.waiting_count || 0);
    const activeDocs = Number(r.active_doctors || 0);
    const level = computeCrowdLevel(
      waiting,
      Number(r.low_crowd_max),
      Number(r.medium_crowd_max)
    );
    const ratio = waiting / Math.max(1, activeDocs);
    const roughWait = Math.round(ratio * Number(r.avg_consultation_minutes || 10));

    return {
      id: r.id,
      name: r.name,
      code: r.code,
      locationWing: r.location_wing,
      waitingCount: waiting,
      inConsultationCount: Number(r.in_consultation_count || 0),
      activeDoctors: activeDocs,
      crowdLevel: level,
      estimatedLoadMinutes:
        r.avg_est_wait_max != null ? Math.round(Number(r.avg_est_wait_max)) : roughWait,
    };
  });

  return {
    date: today,
    updatedAt: new Date().toISOString(),
    departments,
  };
}

/**
 * Transparent statistical rush forecasting using historical de-identified arrival counts.
 * Explicitly NOT presented as AI or machine learning.
 */
export async function getRushPrediction() {
  const [hourlyRows] = await pool.query(
    `SELECT
       HOUR(arrived_at) AS hour_of_day,
       DAYOFWEEK(arrived_at) AS day_of_week,
       COUNT(*) AS arrival_count
     FROM visits
     WHERE arrived_at >= DATE_SUB(NOW(), INTERVAL 60 DAY)
     GROUP BY DAYOFWEEK(arrived_at), HOUR(arrived_at)
     ORDER BY hour_of_day ASC`
  );

  // Build hourly average across all observed days
  const hourBuckets = new Map();
  let totalObservedVisits = 0;

  for (const row of hourlyRows) {
    const hr = Number(row.hour_of_day);
    const count = Number(row.arrival_count);
    totalObservedVisits += count;
    const prev = hourBuckets.get(hr) || { sum: 0, daySamples: 0 };
    hourBuckets.set(hr, { sum: prev.sum + count, daySamples: prev.daySamples + 1 });
  }

  const hourlyForecast = [];
  for (let hr = 8; hr <= 20; hr += 1) {
    const bucket = hourBuckets.get(hr);
    const avgArrivals = bucket
      ? Math.round((bucket.sum / bucket.daySamples) * 10) / 10
      : 0;
    const label = `${String(hr).padStart(2, "0")}:00`;
    hourlyForecast.push({
      hour: hr,
      label,
      expectedArrivals: avgArrivals,
      demandLevel: avgArrivals >= 8 ? "HIGH" : avgArrivals >= 4 ? "MEDIUM" : "LOW",
    });
  }

  const sortedByPeak = [...hourlyForecast].sort(
    (a, b) => b.expectedArrivals - a.expectedArrivals
  );
  const peakWindow =
    totalObservedVisits > 0 && sortedByPeak[0]?.expectedArrivals > 0
      ? sortedByPeak[0]
      : null;

  return {
    method: "historical_statistical_average",
    methodLabel: "Historical Moving Average (Statistical — Not AI/ML)",
    windowDays: 60,
    totalObservedVisits,
    peakHour: peakWindow,
    hourlyForecast,
    disclaimer:
      "Calculated from de-identified arrival counts over the last 60 days. Accuracy improves as more visits are recorded.",
  };
}

/**
 * Generates human-in-the-loop operational suggestions when queues exceed thresholds.
 * Never makes autonomous staffing or clinical decisions.
 */
export async function getStaffSuggestions() {
  const heatmap = await getCrowdHeatmap();
  const suggestions = [];

  for (const dept of heatmap.departments) {
    if (dept.crowdLevel === "HIGH") {
      suggestions.push({
        departmentId: dept.id,
        departmentName: dept.name,
        severity: "high",
        waitingCount: dept.waitingCount,
        activeDoctors: dept.activeDoctors,
        estimatedLoadMinutes: dept.estimatedLoadMinutes,
        recommendation: `High queue load in ${dept.name} (${dept.waitingCount} waiting, ${dept.activeDoctors} active doctor(s)). Review whether an additional available doctor or check-in desk can be assigned.`,
      });
    } else if (dept.waitingCount >= 4 && dept.activeDoctors === 0) {
      suggestions.push({
        departmentId: dept.id,
        departmentName: dept.name,
        severity: "warning",
        waitingCount: dept.waitingCount,
        activeDoctors: 0,
        estimatedLoadMinutes: dept.estimatedLoadMinutes,
        recommendation: `${dept.waitingCount} patient(s) are waiting in ${dept.name} with no doctor marked active. Confirm staffing availability with the department lead.`,
      });
    } else if (dept.crowdLevel === "MEDIUM" && dept.estimatedLoadMinutes >= 35) {
      suggestions.push({
        departmentId: dept.id,
        departmentName: dept.name,
        severity: "medium",
        waitingCount: dept.waitingCount,
        activeDoctors: dept.activeDoctors,
        estimatedLoadMinutes: dept.estimatedLoadMinutes,
        recommendation: `Moderate rush building in ${dept.name} (~${dept.estimatedLoadMinutes} min estimated load). Monitor queue pace.`,
      });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    count: suggestions.length,
    suggestions,
    governanceNote:
      "Suggestions are informational prompts only. All staffing decisions remain under authorized hospital administrator control.",
  };
}

export async function getNoShowAnalysis() {
  const [byDept] = await pool.query(
    `SELECT
       d.id, d.name, d.code,
       COUNT(a.id) AS total_appointments,
       SUM(CASE WHEN a.status = 'no_show' THEN 1 ELSE 0 END) AS no_show_count,
       SUM(CASE WHEN a.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_count
     FROM departments d
     LEFT JOIN appointments a
       ON a.department_id = d.id
       AND a.appointment_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
     WHERE d.is_active = 1
     GROUP BY d.id, d.name, d.code
     ORDER BY no_show_count DESC, d.name ASC`
  );

  const departments = byDept.map((r) => {
    const total = Number(r.total_appointments || 0);
    const missed = Number(r.no_show_count || 0);
    const rate = total > 0 ? Math.round((missed / total) * 1000) / 10 : 0;
    return {
      departmentId: r.id,
      departmentName: r.name,
      code: r.code,
      totalAppointments: total,
      noShowCount: missed,
      cancelledCount: Number(r.cancelled_count || 0),
      noShowRatePercent: rate,
    };
  });

  const [trendRows] = await pool.query(
    `SELECT
       DATE_FORMAT(appointment_date, '%Y-%m-%d') AS day_label,
       COUNT(*) AS total,
       SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) AS no_shows
     FROM appointments
     WHERE appointment_date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
     GROUP BY appointment_date
     ORDER BY appointment_date ASC`
  );

  return {
    windowDays: 30,
    departments,
    recentTrend: trendRows.map((t) => ({
      date: t.day_label,
      total: Number(t.total),
      noShows: Number(t.no_shows),
    })),
  };
}

export async function getAnalyticsBundle() {
  const [deptDistribution] = await pool.query(
    `SELECT
       d.name, d.code,
       COUNT(qt.id) AS total_tokens
     FROM departments d
     LEFT JOIN queue_tokens qt
       ON qt.department_id = d.id
       AND qt.token_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
     WHERE d.is_active = 1
     GROUP BY d.id, d.name, d.code
     ORDER BY total_tokens DESC`
  );

  const [peakHours] = await pool.query(
    `SELECT
       HOUR(arrived_at) AS hour_num,
       COUNT(*) AS arrivals
     FROM visits
     WHERE arrived_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
     GROUP BY HOUR(arrived_at)
     ORDER BY hour_num ASC`
  );

  const [waitByDept] = await pool.query(
    `SELECT
       d.code, d.name,
       ROUND(AVG(TIMESTAMPDIFF(MINUTE, qt.created_at, qt.started_at)), 1) AS avg_wait_min
     FROM departments d
     LEFT JOIN queue_tokens qt
       ON qt.department_id = d.id
       AND qt.started_at IS NOT NULL
       AND qt.token_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
     WHERE d.is_active = 1
     GROUP BY d.id, d.code, d.name
     ORDER BY d.name ASC`
  );

  return {
    departmentDistribution: deptDistribution.map((r) => ({
      name: r.name,
      code: r.code,
      totalTokens: Number(r.total_tokens || 0),
    })),
    peakHours: peakHours.map((r) => ({
      label: `${String(r.hour_num).padStart(2, "0")}:00`,
      arrivals: Number(r.arrivals || 0),
    })),
    avgWaitByDepartment: waitByDept.map((r) => ({
      code: r.code,
      name: r.name,
      avgWaitMinutes: Number(r.avg_wait_min || 0),
    })),
  };
}
