"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  EyeOff,
  ImagePlus,
  Loader2,
  PhoneCall,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ANTI_RAGGING_HELPLINE,
  MAX_ATTACHMENTS_PER_TYPE,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/constants";
import type {
  ComplaintCategory,
  ComplaintPriority,
  HostelBlock,
  Room,
} from "@/types/database";
import { formatBytes } from "@/lib/utils";

interface NewComplaintFormProps {
  categories: ComplaintCategory[];
  blocks: HostelBlock[];
  rooms: Room[];
  defaultBlockId: string | null;
  defaultRoomId: string | null;
}

export function NewComplaintForm({
  categories,
  blocks,
  rooms,
  defaultBlockId,
  defaultRoomId,
}: NewComplaintFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectSlug = searchParams.get("category");

  const initialCategory = React.useMemo(() => {
    if (preselectSlug) {
      const found = categories.find((c) => c.slug === preselectSlug);
      if (found) return found.id;
    }
    return categories[0]?.id ?? "";
  }, [categories, preselectSlug]);

  const [categoryId, setCategoryId] = React.useState(initialCategory);
  const [blockId, setBlockId] = React.useState(defaultBlockId ?? blocks[0]?.id ?? "");
  const [roomId, setRoomId] = React.useState<string>(defaultRoomId ?? "");
  const [roomLabel, setRoomLabel] = React.useState(() => {
    if (defaultRoomId) {
      return rooms.find((r) => r.id === defaultRoomId)?.room_number ?? "";
    }
    return "";
  });
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [priority, setPriority] = React.useState<ComplaintPriority>("medium");
  const [hideIdentity, setHideIdentity] = React.useState(false);
  const [files, setFiles] = React.useState<File[]>([]);
  const [previews, setPreviews] = React.useState<string[]>([]);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const isSafetyRoute = Boolean(selectedCategory?.route_to_admin_only);
  const blockRooms = React.useMemo(
    () => rooms.filter((r) => r.block_id === blockId),
    [rooms, blockId]
  );

  React.useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [files]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const picked = Array.from(e.target.files ?? []);
    if (!picked.length) return;

    const combined = [...files];
    for (const file of picked) {
      if (combined.length >= MAX_ATTACHMENTS_PER_TYPE) {
        toast.warning(`Maximum ${MAX_ATTACHMENTS_PER_TYPE} photos allowed.`);
        break;
      }
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError(`"${file.name}" is not supported. Use JPEG, PNG, or WebP.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setError(`"${file.name}" exceeds the 5 MB limit.`);
        continue;
      }
      combined.push(file);
    }
    setFiles(combined);
    e.target.value = "";
  }

  function removeFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!categoryId || !blockId || !roomLabel.trim()) {
      setError("Please select a category, block, and room/location.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: categoryId,
          block_id: blockId,
          room_id: roomId || null,
          room_label: roomLabel.trim(),
          title: title.trim(),
          description: description.trim(),
          priority: isSafetyRoute ? "urgent" : priority,
          hide_identity: hideIdentity,
          is_safety_emergency: isSafetyRoute,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit complaint.");
        return;
      }

      const complaintId = data.complaint.id as string;
      const ticketId = data.complaint.ticket_id as string;

      // Upload attached photos privately
      let failedUploads = 0;
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("type", "issue");
        const upRes = await fetch(`/api/complaints/${complaintId}/attachments`, {
          method: "POST",
          body: fd,
        });
        if (!upRes.ok) failedUploads++;
      }

      if (failedUploads > 0) {
        toast.warning(
          `Ticket ${ticketId} created, but ${failedUploads} photo(s) failed to upload.`
        );
      } else {
        toast.success(`Complaint submitted! Ticket ID: ${ticketId}`);
      }

      router.push(`/complaints/${complaintId}`);
      router.refresh();
    } catch {
      setError("Network error while submitting complaint. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl sm:text-2xl">Submit a Hostel Complaint</CardTitle>
        <CardDescription>
          Provide clear details and optional photos so our team can resolve your
          issue quickly. You&apos;ll receive a unique ticket ID immediately.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {isSafetyRoute ? (
            <Alert variant="destructive">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Direct Admin Safety Escalation</AlertTitle>
              <AlertDescription className="space-y-2 mt-1">
                <p>
                  Ragging &amp; Safety complaints bypass routine staff queues and
                  are routed <strong>immediately to the Hostel Administrator</strong>{" "}
                  with an urgent <strong>4-hour SLA</strong>.
                </p>
                <a
                  href={`tel:${ANTI_RAGGING_HELPLINE.replace(/-/g, "")}`}
                  className="inline-flex items-center gap-1.5 font-bold underline"
                >
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  Call National Anti-Ragging Helpline: {ANTI_RAGGING_HELPLINE}
                </a>
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                      {cat.route_to_admin_only ? " (Direct to Admin)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedCategory?.description ? (
                <p className="text-xs text-muted-foreground">
                  {selectedCategory.description}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority *</Label>
              <Select
                value={isSafetyRoute ? "urgent" : priority}
                onValueChange={(v) => setPriority(v as ComplaintPriority)}
                disabled={isSafetyRoute}
              >
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low — Routine (48h SLA)</SelectItem>
                  <SelectItem value="medium">Medium — Standard (48h SLA)</SelectItem>
                  <SelectItem value="high">High — Important (48h SLA)</SelectItem>
                  <SelectItem value="urgent">Urgent — Critical / Safety (4h SLA)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Unresolved tickets auto-escalate to Admin after{" "}
                {isSafetyRoute || priority === "urgent" ? "4 hours" : "48 hours"}.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="block">Hostel Block *</Label>
              <Select
                value={blockId}
                onValueChange={(val) => {
                  setBlockId(val);
                  setRoomId("");
                  setRoomLabel("");
                }}
              >
                <SelectTrigger id="block">
                  <SelectValue placeholder="Select hostel block" />
                </SelectTrigger>
                <SelectContent>
                  {blocks.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="room_label">Room / Location *</Label>
              <div className="flex gap-2">
                <Select
                  value={roomId || "custom"}
                  onValueChange={(val) => {
                    if (val === "custom") {
                      setRoomId("");
                    } else {
                      setRoomId(val);
                      const rm = blockRooms.find((r) => r.id === val);
                      if (rm) setRoomLabel(rm.room_number);
                    }
                  }}
                >
                  <SelectTrigger className="w-36 shrink-0" aria-label="Pick room number">
                    <SelectValue placeholder="Pick room" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custom">Other / Common</SelectItem>
                    {blockRooms.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        Room {r.room_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  id="room_label"
                  placeholder="e.g. 204 or Dining Hall"
                  value={roomLabel}
                  onChange={(e) => {
                    setRoomLabel(e.target.value);
                    const match = blockRooms.find(
                      (r) => r.room_number === e.target.value.trim()
                    );
                    setRoomId(match?.id ?? "");
                  }}
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Short Subject / Title *</Label>
            <Input
              id="title"
              placeholder="e.g. Ceiling fan not working in Room 204"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              minLength={5}
              maxLength={160}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Detailed Description *</Label>
            <Textarea
              id="description"
              placeholder="Describe what happened, when it started, and any helpful details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              minLength={10}
              maxLength={4000}
              required
            />
          </div>

          {/* Private Photo Upload */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="photos">Attach Photos (Optional)</Label>
              <span className="text-xs text-muted-foreground">
                JPEG, PNG, WebP · Max 5 MB each · Up to {MAX_ATTACHMENTS_PER_TYPE}
              </span>
            </div>

            <label
              htmlFor="photos"
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-input bg-muted/30 px-4 py-6 text-center transition-colors hover:border-orange-accent hover:bg-muted/50"
            >
              <ImagePlus className="h-7 w-7 text-muted-foreground mb-2" aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">
                Click to upload evidence photos
              </span>
              <span className="text-xs text-muted-foreground mt-0.5">
                Stored privately — accessible only to authorized staff handling your ticket
              </span>
              <input
                id="photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {files.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="relative overflow-hidden rounded-lg border bg-card"
                  >
                    <img
                      src={previews[idx]}
                      alt={file.name}
                      className="h-24 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label={`Remove ${file.name}`}
                      className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-black cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <div className="px-2 py-1 text-[11px] text-muted-foreground truncate">
                      {file.name} ({formatBytes(file.size)})
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Privacy Toggle */}
          <div className="rounded-xl border bg-muted/30 p-4 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <EyeOff className="h-4 w-4 text-orange-accent" aria-hidden="true" />
                <Label htmlFor="hide_identity" className="text-sm font-semibold cursor-pointer">
                  Hide my name from maintenance staff &amp; wardens
                </Label>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Recommended for sensitive or mess/cleanliness feedback. Staff and
                wardens will only see <strong>&ldquo;Anonymous Student&rdquo;</strong>.{" "}
                <strong className="text-foreground">
                  Note: Hostel Admin can still view your identity for verification and safety.
                </strong>
              </p>
            </div>
            <Switch
              id="hide_identity"
              checked={hideIdentity}
              onCheckedChange={setHideIdentity}
            />
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={isSafetyRoute ? "destructive" : "accent"}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {isSafetyRoute ? "Submit Urgent Admin Report" : "Submit Complaint"}
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
