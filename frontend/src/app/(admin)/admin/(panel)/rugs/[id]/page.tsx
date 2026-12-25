"use client";

import { use, useEffect, useState } from "react";
import { api, errorText } from "@/components/admin/api";
import RugForm from "@/components/admin/RugForm";
import type { AdminRug } from "@/lib/types";

export default function EditRug({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [rug, setRug] = useState<AdminRug>();
  const [error, setError] = useState("");
  useEffect(() => {
    api<AdminRug>(`/admin/rugs/${id}`).then(setRug, (e) => setError(errorText(e)));
  }, [id]);
  if (error) return <p className="error">{error}</p>;
  return rug ? <RugForm rug={rug} /> : <p className="loading">Loading…</p>;
}
