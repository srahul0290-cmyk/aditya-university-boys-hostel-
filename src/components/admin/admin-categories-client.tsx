"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ComplaintCategory } from "@/types/database";

export function AdminCategoriesClient({
  initialCategories,
}: {
  initialCategories: ComplaintCategory[];
}) {
  const router = useRouter();
  const [categories, setCategories] = React.useState(initialCategories);
  const [slug, setSlug] = React.useState("");
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [slaHours, setSlaHours] = React.useState("48");
  const [adminOnly, setAdminOnly] = React.useState(false);
  const [adding, setAdding] = React.useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await fetch("/api/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "category",
          slug,
          name,
          description,
          default_sla_hours: Number(slaHours),
          route_to_admin_only: adminOnly,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to add category.");
        return;
      }
      setCategories((prev) => [...prev, data.item]);
      setSlug("");
      setName("");
      setDescription("");
      setAdminOnly(false);
      toast.success(`Added category "${data.item.name}".`);
      router.refresh();
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Add Complaint Category</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="cslug">Slug *</Label>
                <Input id="cslug" placeholder="laundry" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cname">Display Name *</Label>
                <Input id="cname" placeholder="Laundry" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="csla">Default SLA (Hours)</Label>
                <Input id="csla" type="number" min={1} max={720} value={slaHours} onChange={(e) => setSlaHours(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="cdesc">Short Description</Label>
              <Input id="cdesc" placeholder="Describe what belongs in this category" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <Switch checked={adminOnly} onCheckedChange={setAdminOnly} />
                Route straight to Admin (safety / sensitive category)
              </label>
              <Button type="submit" variant="accent" disabled={adding}>
                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Category
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Default SLA</TableHead>
              <TableHead>Routing</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <p className="font-semibold text-sm">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.description}</p>
                </TableCell>
                <TableCell className="font-mono text-xs">{c.slug}</TableCell>
                <TableCell className="text-xs font-medium">{c.default_sla_hours}h</TableCell>
                <TableCell>
                  {c.route_to_admin_only ? (
                    <Badge variant="destructive">
                      <ShieldAlert className="h-3 w-3" />
                      Admin Only
                    </Badge>
                  ) : (
                    <Badge variant="outline">Block Warden</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
