"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  EyeOff,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Star,
  User,
  UserCheck,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  EscalatedBadge,
  PriorityBadge,
  SafetyBadge,
  SlaPill,
  StatusBadge,
} from "@/components/status-badges";
import { ROLE_HOME, STATUS_META, STATUS_ORDER } from "@/lib/constants";
import type {
  ComplaintDetailPayload,
  ComplaintStatus,
  Profile,
  UserRole,
} from "@/types/database";
import { cn, formatDateTime, formatRelative } from "@/lib/utils";

export function ComplaintDetailClient({
  initialData,
  staffList,
  viewerRole,
}: {
  initialData: ComplaintDetailPayload;
  staffList: Profile[];
  viewerRole: UserRole;
}) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const { complaint, attachments, comments, history } = data;

  const [commentBody, setCommentBody] = React.useState("");
  const [isInternal, setIsInternal] = React.useState(false);
  const [postingComment, setPostingComment] = React.useState(false);

  const [selectedStaff, setSelectedStaff] = React.useState(complaint.assigned_to ?? "");
  const [assigning, setAssigning] = React.useState(false);

  const [statusNote, setStatusNote] = React.useState("");
  const [nextStatus, setNextStatus] = React.useState<ComplaintStatus>(complaint.status);
  const [updatingStatus, setUpdatingStatus] = React.useState(false);

  const [uploadingProof, setUploadingProof] = React.useState(false);

  const [reopenOpen, setReopenOpen] = React.useState(false);
  const [reopenReason, setReopenReason] = React.useState("");
  const [reopening, setReopening] = React.useState(false);

  const [rating, setRating] = React.useState(5);
  const [feedback, setFeedback] = React.useState("");
  const [ratingBusy, setRatingBusy] = React.useState(false);

  const issuePhotos = attachments.filter((a) => a.attachment_type === "issue");
  const proofPhotos = attachments.filter((a) => a.attachment_type === "proof");
  const currentStepIdx = STATUS_ORDER.indexOf(complaint.status);

  async function refreshDetail() {
    const res = await fetch(`/api/complaints/${complaint.id}`, { cache: "no-store" });
    if (res.ok) {
      const fresh = (await res.json()) as ComplaintDetailPayload;
      setData(fresh);
      setNextStatus(fresh.complaint.status);
      setSelectedStaff(fresh.complaint.assigned_to ?? "");
    }
    router.refresh();
  }

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setPostingComment(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentBody.trim(), is_internal: isInternal }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to post comment.");
        return;
      }
      setCommentBody("");
      setIsInternal(false);
      toast.success("Reply posted.");
      await refreshDetail();
    } finally {
      setPostingComment(false);
    }
  }

  async function handleAssign() {
    if (!selectedStaff) return;
    setAssigning(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "assign", staff_id: selectedStaff }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to assign staff.");
        return;
      }
      toast.success("Maintenance staff assigned.");
      await refreshDetail();
    } finally {
      setAssigning(false);
    }
  }

  async function handleStatusUpdate(target?: ComplaintStatus) {
    const statusToSet = target ?? nextStatus;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "status",
          status: statusToSet,
          note: statusNote.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to update status.");
        return;
      }
      setStatusNote("");
      toast.success(`Status updated to ${STATUS_META[statusToSet].label}.`);
      await refreshDetail();
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleProofUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", "proof");
      const res = await fetch(`/api/complaints/${complaint.id}/attachments`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Proof upload failed.");
        return;
      }
      toast.success("Proof photo uploaded.");
      await refreshDetail();
    } finally {
      setUploadingProof(false);
      e.target.value = "";
    }
  }

  async function handleReopen() {
    if (reopenReason.trim().length < 5) {
      toast.error("Please enter a short reason (at least 5 characters).");
      return;
    }
    setReopening(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reopen", reason: reopenReason.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to reopen complaint.");
        return;
      }
      setReopenOpen(false);
      setReopenReason("");
      toast.success("Complaint reopened and sent back to the team.");
      await refreshDetail();
    } finally {
      setReopening(false);
    }
  }

  async function handleRate(e: React.FormEvent) {
    e.preventDefault();
    setRatingBusy(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rate",
          rating,
          feedback: feedback.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not submit rating.");
        return;
      }
      toast.success("Thank you for rating! Ticket closed.");
      await refreshDetail();
    } finally {
      setRatingBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Link
            href={ROLE_HOME[viewerRole]}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-orange-accent">
              {complaint.ticket_id}
            </span>
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            {complaint.is_safety_emergency ? <SafetyBadge /> : null}
            {complaint.is_escalated ? <EscalatedBadge /> : null}
            <SlaPill dueAt={complaint.sla_due_at} status={complaint.status} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {complaint.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {complaint.block_code} ({complaint.block_name}) · Location:{" "}
            <strong className="text-foreground">{complaint.room_label}</strong> · Category:{" "}
            <strong className="text-foreground">{complaint.category_name}</strong> · Submitted{" "}
            {formatRelative(complaint.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {data.canReopen ? (
            <Dialog open={reopenOpen} onOpenChange={setReopenOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reopen Ticket
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Reopen Complaint {complaint.ticket_id}</DialogTitle>
                  <DialogDescription>
                    Let the team know why the issue is not yet resolved.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 py-2">
                  <Label htmlFor="reopen_reason">Reason for reopening *</Label>
                  <Textarea
                    id="reopen_reason"
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="e.g. The fan stopped working again after 2 hours..."
                    rows={4}
                  />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setReopenOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="accent" onClick={handleReopen} disabled={reopening}>
                    {reopening ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    Confirm Reopen
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ) : null}
        </div>
      </div>

      {/* Escalation / Safety Alert */}
      {complaint.is_escalated ? (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>
            {complaint.is_safety_emergency
              ? "Ragging / Safety Direct Escalation"
              : "Escalated to Administrator"}
          </AlertTitle>
          <AlertDescription>
            {complaint.escalation_reason ||
              `Unresolved past the ${complaint.sla_hours}-hour SLA deadline.`}{" "}
            {complaint.escalated_at ? `(${formatDateTime(complaint.escalated_at)})` : null}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Visual Status Timeline */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Status Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="grid gap-3 grid-cols-2 sm:grid-cols-5">
            {STATUS_ORDER.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <li key={step} className="flex items-start gap-2.5">
                  <span
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      isCurrent
                        ? "bg-orange-accent text-white ring-4 ring-orange-accent/20"
                        : reached
                          ? "bg-emerald-600 text-white"
                          : "bg-muted text-muted-foreground"
                    )}
                  >
                    {reached && !isCurrent ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-xs font-semibold leading-tight",
                        reached ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {STATUS_META[step].label}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {STATUS_META[step].description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description & Photos */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Complaint Description</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {complaint.description}
              </p>

              {issuePhotos.length > 0 ? (
                <div className="space-y-2 pt-3 border-t">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Issue Photos ({issuePhotos.length})
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {issuePhotos.map((att) => (
                      <a
                        key={att.id}
                        href={att.signed_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group overflow-hidden rounded-lg border bg-muted block"
                      >
                        <img
                          src={att.signed_url}
                          alt={att.file_name}
                          className="h-32 w-full object-cover transition-transform group-hover:scale-105"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              {proofPhotos.length > 0 || data.canUploadProof ? (
                <div className="space-y-2 pt-3 border-t">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                      Resolution Proof Photos ({proofPhotos.length})
                    </p>
                    {data.canUploadProof ? (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-card px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
                        {uploadingProof ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ImagePlus className="h-3.5 w-3.5" />
                        )}
                        Upload Proof
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleProofUpload}
                          className="sr-only"
                          disabled={uploadingProof}
                        />
                      </label>
                    ) : null}
                  </div>
                  {proofPhotos.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {proofPhotos.map((att) => (
                        <a
                          key={att.id}
                          href={att.signed_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group overflow-hidden rounded-lg border border-emerald-200 dark:border-emerald-900 bg-muted block"
                        >
                          <img
                            src={att.signed_url}
                            alt={att.file_name}
                            className="h-32 w-full object-cover transition-transform group-hover:scale-105"
                          />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No proof photos uploaded yet. Attach a photo after completing the fix.
                    </p>
                  )}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Student Rating Widget */}
          {data.canRate ? (
            <Card className="border-emerald-300 dark:border-emerald-900">
              <CardHeader>
                <CardTitle className="text-base">Rate the Solution &amp; Close Ticket</CardTitle>
                <CardDescription>
                  Was your issue fixed satisfactorily? Share your rating to close this ticket.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRate} className="space-y-4">
                  <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`${star} star${star > 1 ? "s" : ""}`}
                        className="p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        <Star
                          className={cn(
                            "h-7 w-7 transition-colors",
                            star <= rating
                              ? "fill-amber-400 text-amber-500"
                              : "text-slate-300 dark:text-slate-600"
                          )}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm font-semibold text-foreground">
                      {rating} / 5
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="feedback">Feedback (optional)</Label>
                    <Textarea
                      id="feedback"
                      placeholder="Comment on repair speed or quality..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      rows={2}
                    />
                  </div>
                  <Button type="submit" variant="accent" disabled={ratingBusy}>
                    {ratingBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Submit Rating &amp; Close
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : complaint.rating !== null ? (
            <Card className="bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  Student Rating
                  <span className="inline-flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={cn(
                          "h-4 w-4",
                          s <= (complaint.rating ?? 0)
                            ? "fill-amber-400 text-amber-500"
                            : "text-slate-300 dark:text-slate-600"
                        )}
                      />
                    ))}
                  </span>
                </CardTitle>
              </CardHeader>
              {complaint.rating_feedback ? (
                <CardContent>
                  <p className="text-sm text-foreground italic">
                    &ldquo;{complaint.rating_feedback}&rdquo;
                  </p>
                </CardContent>
              ) : null}
            </Card>
          ) : null}

          {/* Comments Thread */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-orange-accent" aria-hidden="true" />
                Comments &amp; Updates ({comments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {comments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  No messages yet. Post a reply below to communicate directly.
                </p>
              ) : (
                <div className="space-y-3">
                  {comments.map((cm) => (
                    <div
                      key={cm.id}
                      className={cn(
                        "rounded-lg border p-3.5 text-sm",
                        cm.is_system_event
                          ? "bg-muted/60 border-dashed text-muted-foreground text-xs"
                          : cm.is_internal
                            ? "bg-amber-50/70 border-amber-300 dark:bg-amber-950/30 dark:border-amber-800"
                            : "bg-card"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {cm.author_name}
                          </span>
                          {!cm.is_system_event ? (
                            <Badge variant="outline" className="text-[10px] uppercase py-0">
                              {cm.author_role}
                            </Badge>
                          ) : null}
                          {cm.is_internal ? (
                            <Badge variant="warning" className="text-[10px] py-0">
                              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                              Internal Note
                            </Badge>
                          ) : null}
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {formatDateTime(cm.created_at)}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{cm.body}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handlePostComment} className="space-y-3 pt-3 border-t">
                <Label htmlFor="comment_body">Add a Reply</Label>
                <Textarea
                  id="comment_body"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Write an update, question, or repair note..."
                  rows={3}
                  required
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {data.canAddInternalNote ? (
                    <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                      <Checkbox
                        checked={isInternal}
                        onCheckedChange={(v) => setIsInternal(v === true)}
                      />
                      Internal staff/warden note (hidden from student)
                    </label>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Visible to assigned staff &amp; hostel administration
                    </span>
                  )}
                  <Button
                    type="submit"
                    size="sm"
                    variant="accent"
                    disabled={postingComment || !commentBody.trim()}
                  >
                    {postingComment ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Send Reply
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-5">
          {/* Reporter & Assignment Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Ticket Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                {complaint.identity_masked ? (
                  <EyeOff className="h-4 w-4 text-orange-accent mt-0.5 shrink-0" />
                ) : (
                  <User className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                )}
                <div>
                  <p className="text-xs text-muted-foreground">Submitted By</p>
                  <p className="font-medium text-foreground">
                    {complaint.student_name}
                  </p>
                  {complaint.student_roll_number ? (
                    <p className="text-xs font-mono text-muted-foreground">
                      {complaint.student_roll_number}
                    </p>
                  ) : null}
                  {complaint.hide_identity && viewerRole === "admin" ? (
                    <p className="text-[11px] text-orange-700 dark:text-orange-300 mt-0.5">
                      Hidden from staff (visible to Admin)
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-2 border-t">
                <Wrench className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Assigned Staff</p>
                  <p className="font-medium text-foreground">
                    {complaint.assigned_staff_name ?? "Not yet assigned"}
                  </p>
                  {complaint.assigned_staff_specialty ? (
                    <p className="text-xs text-muted-foreground">
                      {complaint.assigned_staff_specialty}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-2 border-t">
                <Clock className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">SLA Deadline ({complaint.sla_hours}h)</p>
                  <p className="font-medium text-foreground">
                    {formatDateTime(complaint.sla_due_at)}
                  </p>
                </div>
              </div>

              {complaint.reopen_count > 0 ? (
                <div className="pt-2 border-t text-xs text-amber-700 dark:text-amber-300 font-medium">
                  Reopened {complaint.reopen_count} time{complaint.reopen_count > 1 ? "s" : ""}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Warden / Admin Assign Control */}
          {data.canAssign ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-orange-accent" aria-hidden="true" />
                  Assign Maintenance Staff
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                  <SelectTrigger aria-label="Select maintenance staff">
                    <SelectValue placeholder="Choose technician" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffList.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.full_name}
                        {s.staff_specialty ? ` — ${s.staff_specialty}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  className="w-full"
                  onClick={handleAssign}
                  disabled={!selectedStaff || assigning}
                >
                  {assigning ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {complaint.assigned_to ? "Reassign Staff" : "Assign Staff"}
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {/* Status Update Control */}
          {data.canUpdateStatus ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Update Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select
                  value={nextStatus}
                  onValueChange={(v) => setNextStatus(v as ComplaintStatus)}
                >
                  <SelectTrigger aria-label="Select next status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_ORDER.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_META[s].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Textarea
                  placeholder="Optional status update note..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  rows={2}
                />
                <Button
                  variant="accent"
                  className="w-full"
                  onClick={() => handleStatusUpdate()}
                  disabled={updatingStatus || nextStatus === complaint.status}
                >
                  {updatingStatus ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Save Status Update
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {/* Audit History */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Activity History</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 border-l-2 border-muted pl-4">
                {history.map((h) => (
                  <li key={h.id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-orange-accent" />
                    <p className="font-semibold text-foreground">
                      {STATUS_META[h.to_status]?.label ?? h.to_status}
                    </p>
                    {h.note ? (
                      <p className="text-muted-foreground mt-0.5">{h.note}</p>
                    ) : null}
                    <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                      {h.changed_by_name} · {formatDateTime(h.created_at)}
                    </p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
