// pages/admin/embudo.tsx
// ----------------------------------------------------------------------------
// Sprint Bloque D item 10 (2026-12-07) — PANEL-EMBUDO.
//
// Vista admin con conteos simples del embudo de conversión (pedido PO cola
// activa item 10). Solo counts, sin listados ni charts complejos. Detrás de
// is_admin() via RoleGuard.
// ----------------------------------------------------------------------------
import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { supabase } from '../../lib/supabaseClient';
import RoleGuard from '../../components/Shared/RoleGuard';
import AdminLayout from '../../components/Admin/AdminLayout';
import { ArrowLeft, Users, UserPlus, FileText, CheckCircle, TrendingUp, AlertTriangle, Loader2 } from 'lucide-react';
import type { PanelEmbudoResponse } from '../api/admin/panel-embudo';

function PanelEmbudo() {
    const [data, setData] = useState<PanelEmbudoResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        (async () => {
            setLoading(true);
            setError(null);
            try {
                const { data: sessionData } = await supabase.auth.getSession();
                const token = sessionData?.session?.access_token;
                if (!token) {
                    setError('Sesión no iniciada');
                    return;
                }
                const res = await fetch('/api/admin/panel-embudo', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) {
                    setError(`Error ${res.status}: ${await res.text()}`);
                    return;
                }
                const json = (await res.json()) as PanelEmbudoResponse;
                setData(json);
            } catch (err) {
                setError((err as Error).message);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const totalProveedoresAprobados = data?.publicaron_primer_servicio.total_proveedores_aprobados ?? 0;
    const conAlMenos1 = data?.publicaron_primer_servicio.con_al_menos_1_servicio_activo ?? 0;
    const conFichaCompleta = data?.completaron_ficha.con_ficha_minima_completa ?? 0;
    const pctPublicaron = totalProveedoresAprobados > 0
        ? Math.round((conAlMenos1 / totalProveedoresAprobados) * 100)
        : 0;
    const pctFichaCompleta = totalProveedoresAprobados > 0
        ? Math.round((conFichaCompleta / totalProveedoresAprobados) * 100)
        : 0;

    return (
        <AdminLayout>
            <Head>
                <title>Embudo · Admin Pawnecta</title>
            </Head>
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4">
                    <ArrowLeft size={16} /> Volver al hub
                </Link>

                <div className="flex items-center gap-3 mb-6">
                    <TrendingUp className="text-accent-700" size={28} />
                    <h1 className="text-2xl font-bold text-slate-900">Embudo de conversión</h1>
                </div>

                {loading && (
                    <div className="flex items-center gap-2 text-slate-600"><Loader2 className="animate-spin" size={18} /> Cargando conteos...</div>
                )}

                {error && !loading && (
                    <div className="flex items-start gap-3 p-4 bg-rose-50 border border-rose-200 rounded-xl">
                        <AlertTriangle className="text-rose-700 shrink-0 mt-0.5" size={20} />
                        <div>
                            <p className="font-semibold text-rose-900">No pudimos cargar el panel</p>
                            <p className="text-sm text-rose-800 mt-1">{error}</p>
                        </div>
                    </div>
                )}

                {data && !loading && !error && (
                    <div className="space-y-6">
                        {/* Registros por semana */}
                        <section className="bg-white border border-slate-200 rounded-2xl p-5">
                            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 mb-4">
                                <Users size={20} className="text-slate-600" />
                                Registros por semana (últimas 8 semanas)
                            </h2>
                            {data.registros_por_semana.length === 0 ? (
                                <p className="text-sm text-slate-500">Sin registros en el período.</p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                                                <th className="py-2 pr-4">Semana</th>
                                                <th className="py-2 pr-4">Inicio (lunes)</th>
                                                <th className="py-2 pr-4 text-right">Proveedores</th>
                                                <th className="py-2 pr-4 text-right">Tutores</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.registros_por_semana.map(r => (
                                                <tr key={r.semana_iso} className="border-b border-slate-100 last:border-b-0">
                                                    <td className="py-2 pr-4 font-mono text-slate-700">{r.semana_iso}</td>
                                                    <td className="py-2 pr-4 text-slate-500">{r.semana_inicio}</td>
                                                    <td className="py-2 pr-4 text-right font-semibold text-slate-900">{r.proveedores}</td>
                                                    <td className="py-2 pr-4 text-right font-semibold text-slate-900">{r.tutores}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>

                        {/* Primer servicio + Ficha completa */}
                        <div className="grid sm:grid-cols-2 gap-4">
                            <section className="bg-white border border-slate-200 rounded-2xl p-5">
                                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
                                    <UserPlus size={16} className="text-slate-500" />
                                    Publicaron primer servicio
                                </h2>
                                <p className="text-3xl font-bold text-slate-900">
                                    {conAlMenos1}
                                    <span className="text-base font-normal text-slate-500"> / {totalProveedoresAprobados}</span>
                                </p>
                                <p className="text-sm text-slate-600 mt-1">
                                    {pctPublicaron}% de los proveedores aprobados tiene al menos 1 servicio activo.
                                </p>
                            </section>

                            <section className="bg-white border border-slate-200 rounded-2xl p-5">
                                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
                                    <CheckCircle size={16} className="text-slate-500" />
                                    Completaron ficha
                                </h2>
                                <p className="text-3xl font-bold text-slate-900">
                                    {conFichaCompleta}
                                    <span className="text-base font-normal text-slate-500"> / {totalProveedoresAprobados}</span>
                                </p>
                                <p className="text-sm text-slate-600 mt-1">
                                    {pctFichaCompleta}% con foto + descripción + comuna + contacto (WhatsApp o teléfono).
                                </p>
                            </section>
                        </div>

                        {/* Origen de registros — placeholder */}
                        <section className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">
                                <FileText size={16} className="text-slate-500" />
                                Origen de registros
                            </h2>
                            <p className="text-sm text-slate-600">
                                {data.origen_de_registros.mensaje}
                            </p>
                        </section>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}

export default function PanelEmbudoPage() {
    return (
        <RoleGuard requiredRole="admin">
            <PanelEmbudo />
        </RoleGuard>
    );
}
