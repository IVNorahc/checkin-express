import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS })
  }

  try {
    const payload = await req.json()
    const {
      nom_etablissement,
      nom_contact,
      fonction,
      email,
      telephone,
      ville,
      nombre_chambres,
      message,
    } = payload

    // Validation minimale
    if (!nom_etablissement || !nom_contact || !email || !telephone || !ville || !nombre_chambres) {
      return json({ error: "Champs obligatoires manquants." }, 400, CORS_HEADERS)
    }

    // ── 1. Insérer en base ────────────────────────────────────────────────────
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!
    const serviceKey  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    const supabase = createClient(supabaseUrl, serviceKey)

    const { error: dbError } = await supabase.from("demandes_demo").insert({
      nom_etablissement,
      nom_contact,
      fonction: fonction || null,
      email,
      telephone,
      ville,
      nombre_chambres,
      message: message || null,
      statut: "nouvelle",
    })

    if (dbError) {
      console.error("[send-demo-request] DB error:", dbError)
      return json({ error: "Erreur lors de l'enregistrement de la demande." }, 500, CORS_HEADERS)
    }

    // ── 2. Envoyer l'email de notification à l'admin ─────────────────────────
    const resendApiKey = Deno.env.get("RESEND_API_KEY")
    if (resendApiKey) {
      const html = buildNotificationHtml({
        nom_etablissement, nom_contact, fonction, email, telephone, ville, nombre_chambres, message,
      })

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: "Check-in Express <noreply@checkinexpress.app>",
          reply_to: email,
          to: ["perceptasn@gmail.com"],
          subject: `🎯 Nouvelle demande de démo — ${nom_etablissement} (${ville})`,
          html,
        }),
      })

      if (!res.ok) {
        const body = await res.text()
        console.error("[send-demo-request] Resend error:", res.status, body)
        // On ne fait pas échouer la requête : la DB est déjà enregistrée
      } else {
        console.log("[send-demo-request] ✓ email envoyé pour", nom_etablissement)
      }
    }

    return json({ success: true }, 200, CORS_HEADERS)

  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error("[send-demo-request] Error:", msg)
    return json({ error: msg }, 500, CORS_HEADERS)
  }
})

// ─── Template email ───────────────────────────────────────────────────────────

function buildNotificationHtml(data: {
  nom_etablissement: string
  nom_contact: string
  fonction?: string
  email: string
  telephone: string
  ville: string
  nombre_chambres: string
  message?: string
}): string {
  const rows = [
    ["Établissement",    data.nom_etablissement],
    ["Contact",          data.nom_contact],
    ["Fonction",         data.fonction || "—"],
    ["Email",            `<a href="mailto:${data.email}" style="color:#1e3a8a;">${data.email}</a>`],
    ["Téléphone / WhatsApp", `<a href="https://wa.me/${data.telephone.replace(/\D/g,'')}" style="color:#1e3a8a;">${data.telephone}</a>`],
    ["Ville",            data.ville],
    ["Nombre de chambres", data.nombre_chambres],
    ["Message",          data.message || "—"],
  ].map(([label, value]) => `
    <tr>
      <td style="padding:10px 12px; font-size:13px; font-weight:600; color:#475569; width:38%; background:#f8fafc; border-bottom:1px solid #e2e8f0;">${label}</td>
      <td style="padding:10px 12px; font-size:13px; color:#1e293b; border-bottom:1px solid #e2e8f0;">${value}</td>
    </tr>
  `).join("")

  return `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"/><title>Nouvelle demande de démo</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f5f9;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" border="0"
        style="max-width:560px;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 24px rgba(30,58,138,0.08);">

        <tr>
          <td style="background:linear-gradient(135deg,#1e3a8a 0%,#2563eb 100%);padding:28px 30px;text-align:center;">
            <h1 style="margin:0;font-size:20px;font-weight:800;color:#fff;">🎯 Nouvelle demande de démo</h1>
            <p style="margin:6px 0 0;font-size:13px;color:#93c5fd;">Check-in Express — À traiter sous 24h</p>
          </td>
        </tr>

        <tr>
          <td style="padding:28px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0"
              style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
              ${rows}
            </table>

            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;">
              <tr>
                <td style="text-align:center;">
                  <a href="mailto:${data.email}?subject=Re: Votre demande de démo Check-in Express"
                    style="display:inline-block;background:linear-gradient(135deg,#1e3a8a,#2563eb);color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 32px;border-radius:10px;">
                    Répondre à ${data.nom_contact} →
                  </a>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <tr>
          <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 32px;text-align:center;">
            <p style="margin:0;font-size:12px;color:#94a3b8;">© 2026 Percepta SUARL · Check-in Express</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
`
}

// ─── Helper ───────────────────────────────────────────────────────────────────

function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...extraHeaders },
  })
}
