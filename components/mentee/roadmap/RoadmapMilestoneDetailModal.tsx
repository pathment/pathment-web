"use client";
import { RichTextReader } from "@/components/shared/RichTextReader";

import {
  CheckCircle2,
  Clock,
  Award,
  FileCode,
  BookOpen,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { Modal, cancelButton, primaryButton } from "@/components/shared/Modal";
import type { MenteeRoadmapStep } from "@/lib/services/roadmap-api";
import { useRouter } from "next/navigation";

interface RoadmapMilestoneDetailModalProps {
  step: MenteeRoadmapStep | null;
  onClose: () => void;
}

export function RoadmapMilestoneDetailModal({
  step,
  onClose,
}: RoadmapMilestoneDetailModalProps) {
  const router = useRouter();

  if (!step) return null;

  const isCompleted = step.done || step.status === "completed";
  const isCurrent = step.current || step.status === "current";

  const handleAction = () => {
    onClose();
    if (step.assignedTask?.id) {
      router.push(`/mentee/tasks/${step.assignedTask.id}`);
    } else {
      router.push("/mentee/tasks");
    }
  };

  return (
    <Modal
      title={step.title}
      subtitle={<span className="capitalize">{isCompleted ? "Completed" : isCurrent ? "In progress" : "Upcoming"} · {step.type || "Assignment"}</span>}
      onClose={onClose}
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className={cancelButton}>Close</button>
          <button type="button" onClick={handleAction} className={primaryButton}>
            {isCompleted ? "View task and feedback" : "Go to task"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </>
      }
    >
        <div className="space-y-6">
          {/* Metadata Bar */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-center">
            <div>
              <div className="text-[11px] text-slate-500 font-medium">
                Difficulty
              </div>
              <div className="text-xs font-bold text-slate-800 capitalize mt-0.5">
                {step.difficulty || "Standard"}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 font-medium">
                Est. Hours
              </div>
              <div className="text-xs font-bold text-slate-800 mt-0.5">
                {step.estimatedHours != null
                  ? `${step.estimatedHours} hrs`
                  : "N/A"}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 font-medium">
                {isCompleted ? "Points Earned" : "Base Points"}
              </div>
              <div
                className={`text-xs font-bold mt-0.5 ${isCompleted ? "text-emerald-600" : "text-brand-700"}`}
              >
                {isCompleted && step.assignedTask?.pointsAwarded != null
                  ? `+${step.assignedTask.pointsAwarded} pts`
                  : step.pointsBase != null
                    ? `${step.pointsBase} pts`
                    : "N/A"}
              </div>
            </div>
          </div>

          {/* Description */}
          {step.description && (
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Overview
              </h4>
              <RichTextReader
                content={step.description}
                className="text-sm text-muted-foreground"
              />
            </div>
          )}

          {/* Deliverable */}
          {step.deliverable && (
            <div className="p-4 bg-brand-50/50 rounded-xl border border-brand-100">
              <h4 className="text-xs font-bold text-brand-900 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                <FileCode className="w-4 h-4 text-brand-600" />
                Required Deliverable
              </h4>
              <p className="text-xs text-brand-800 leading-relaxed">
                {step.deliverable}
              </p>
            </div>
          )}

          {/* Acceptance Criteria */}
          {step.acceptanceCriteria && step.acceptanceCriteria.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Acceptance Criteria
              </h4>
              <ul className="space-y-2">
                {step.acceptanceCriteria.map((criterion, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs text-slate-700"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{criterion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Attached Resources */}
          {step.resources && step.resources.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Learning Resources
              </h4>
              <div className="space-y-2">
                {step.resources.map((res, idx) => {
                  const rawUrl = res.url?.trim();
                  if (!rawUrl) {
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700"
                      >
                        <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">{res.title}</span>
                      </div>
                    );
                  }
                  const href =
                    rawUrl.startsWith("http://") ||
                    rawUrl.startsWith("https://")
                      ? rawUrl
                      : `https://${rawUrl}`;
                  return (
                    <a
                      key={idx}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl hover:border-brand-300 hover:bg-brand-50/50 transition-all text-xs font-medium text-slate-800 group"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <BookOpen className="w-4 h-4 text-brand-600 shrink-0" />
                        <span className="truncate">{res.title}</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-600 shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
    </Modal>
  );
}
