import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { Button, Input, Modal, Select } from "../ui";
import { queueService } from "../../services/queueService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";

export default function PriorityModal({ token, onClose, onUpdated }) {
  const { showToast } = useToast();
  const [priorityLevel, setPriorityLevel] = useState("normal");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (token) {
      setPriorityLevel(token.priority_level || "normal");
      setReason("");
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;
    if (reason.trim().length < 5) {
      showToast({
        title: "Reason required",
        message: "Enter at least 5 characters explaining this staff-verified override.",
        type: "warning",
      });
      return;
    }

    setSaving(true);
    try {
      await queueService.updatePriority(token.id, priorityLevel, reason.trim());
      showToast({
        title: "Priority updated",
        message: `Token ${token.token_code} priority override recorded in audit logs.`,
        type: "success",
      });
      onUpdated?.();
      onClose?.();
    } catch (err) {
      showToast({
        title: "Priority update failed",
        message: getApiErrorMessage(err),
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(token)}
      onClose={() => !saving && onClose?.()}
      title={token ? `Update Priority: ${token.token_code}` : "Update Priority"}
      description="Authorized hospital staff only — every override is permanently audited."
      footer={
        <>
          <Button variant="outline" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={handleSubmit}>
            Save & Log Override
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-3 text-xs text-amber-800 dark:text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            MediQueue does not triage automatically. Verify priority under
            hospital policy before overriding queue order.
          </span>
        </div>

        <Select
          label="Priority Level"
          value={priorityLevel}
          onChange={(e) => setPriorityLevel(e.target.value)}
          options={[
            { value: "normal", label: "Normal Queue" },
            { value: "priority", label: "Priority (Staff Verified)" },
            {
              value: "urgent_staff_verified",
              label: "Urgent (Staff Verified)",
            },
          ]}
        />

        <Input
          label="Verification Reason"
          required
          placeholder="e.g., Senior citizen assistance verified at Desk A1"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          hint="Minimum 5 characters. Stored with your staff ID and timestamp."
        />
      </form>
    </Modal>
  );
}
