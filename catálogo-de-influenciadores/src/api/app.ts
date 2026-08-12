import "dotenv/config";
import express from "express";
import {
  dbGetAll,
  dbCreate,
  dbToggleFavorite,
  dbDelete,
  dbBulkInsert,
  dbUpdate
} from "../lib/db.js";
import {
  getCurrentSyncState,
  runApifySync,
  resetSyncState
} from "../services/instagramUpdater.js";
import { supabaseStorage, supabaseAuth } from "../lib/supabase.js";

const USER_AVATARS_BUCKET = "user-avatars";

// Shared Express app: all /api/* routes, no static/Vite serving and no .listen() here.
// server.ts (local/traditional hosting) and api/[...path].ts (Vercel serverless) both
// mount this same app, so the route logic only lives in one place.
export const app = express();

// Trust the platform's proxy (Vercel, or any reverse proxy in front locally) so req.ip
// reflects the real client IP from X-Forwarded-For — needed for per-IP login lockout to work.
app.set("trust proxy", true);

app.use(express.json({ limit: "10mb" }));

// Ensure database is seeded on first run against an empty Supabase table
export async function ensureDatabaseSeeded() {
  await dbGetAll();
}

// Brute force protection state. NOTE: on serverless (Vercel) this resets whenever a cold
// instance spins up, so lockout isn't as strict there as on a persistent server — acceptable
// for this app's scale, but worth knowing if you rely on it heavily.
const loginAttempts: Record<string, { count: number; lockUntil: number }> = {};

// -----------------------------------------------------
// API ENDPOINTS
// -----------------------------------------------------

// Get all influencers
app.get("/api/influencers", async (req, res) => {
  try {
    const influencers = await dbGetAll();
    res.json({ success: true, data: influencers });
  } catch (error: any) {
    console.error("[API] Error fetching influencers:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create influencer
app.post("/api/influencers", async (req, res) => {
  try {
    const { nome, link_perfil, seguidores, categoria_sobre, engajamento, preco_estimado, publico_alvo, rede_social, foto_url, grupo, media_valor, tag_bet } = req.body;

    if (!nome || !link_perfil) {
      return res.status(400).json({ success: false, error: "Nome e Link de Perfil são obrigatórios" });
    }

    const followersCount = Number(seguidores) || 0;

    // classificacao is not set here — a Postgres trigger (catalogo.calcular_classificacao)
    // computes it from seguidores on every insert/update, so anything sent here would be
    // silently discarded anyway (dbCreate/influencerToRow never forward it to the row).
    const influencerData = {
      nome,
      link_perfil,
      seguidores: followersCount,
      categoria_sobre: categoria_sobre || "Geral",
      engajamento: Number(engajamento) || 0.0,
      preco_estimado: Number(preco_estimado) || 0.0,
      is_favorito: false,
      updated_at: new Date().toISOString(),
      publico_alvo: publico_alvo || "Geral",
      rede_social: rede_social || undefined,
      foto_url: foto_url || undefined,
      grupo: grupo || "catalogo",
      media_valor: media_valor || undefined,
      tag_bet: !!tag_bet
    };

    const newDoc = await dbCreate(influencerData);
    res.json({ success: true, data: newDoc });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update influencer favorite status
app.post("/api/influencers/toggle-favorite/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const isFavorito = await dbToggleFavorite(id);
    res.json({ success: true, is_favorito: isFavorito });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete influencer
app.delete("/api/influencers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await dbDelete(id);
    res.json({ success: true, message: "Influenciador removido com sucesso" });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update influencer
app.put("/api/influencers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nome,
      link_perfil,
      seguidores,
      categoria_sobre,
      engajamento,
      preco_estimado,
      publico_alvo,
      rede_social,
      foto_url,
      grupo,
      media_valor,
      tag_bet
    } = req.body;

    const updatedFields: any = {};
    if (nome !== undefined) updatedFields.nome = nome;
    if (link_perfil !== undefined) updatedFields.link_perfil = link_perfil;

    if (seguidores !== undefined) {
      updatedFields.seguidores = Number(seguidores) || 0;
    }

    if (categoria_sobre !== undefined) updatedFields.categoria_sobre = categoria_sobre;
    if (engajamento !== undefined) updatedFields.engajamento = Number(engajamento) || 0.0;
    if (preco_estimado !== undefined) updatedFields.preco_estimado = Number(preco_estimado) || 0.0;
    if (publico_alvo !== undefined) updatedFields.publico_alvo = publico_alvo;
    if (rede_social !== undefined) updatedFields.rede_social = rede_social;
    if (foto_url !== undefined) updatedFields.foto_url = foto_url;
    if (grupo !== undefined) updatedFields.grupo = grupo;
    if (media_valor !== undefined) updatedFields.media_valor = media_valor;
    if (tag_bet !== undefined) updatedFields.tag_bet = !!tag_bet;

    updatedFields.updated_at = new Date().toISOString();

    const updatedDoc = await dbUpdate(id, updatedFields);
    res.json({ success: true, data: updatedDoc });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Bulk Insert (from validated client CSV parser)
app.post("/api/influencers/bulk", async (req, res) => {
  try {
    const { influencers } = req.body;
    if (!Array.isArray(influencers)) {
      return res.status(400).json({ success: false, error: "Lista de influenciadores inválida" });
    }

    // Fields stay undefined when the caller didn't provide them — dbBulkInsert relies on
    // that to tell "blank cell, don't touch on update" apart from "explicitly zero/empty".
    // Defaults for genuinely new rows are applied later, inside influencerToRow.
    const processed = influencers.map((inf: any) => ({
      nome: inf.nome,
      link_perfil: inf.link_perfil,
      seguidores: inf.seguidores !== undefined ? Number(inf.seguidores) : undefined,
      categoria_sobre: inf.categoria_sobre || undefined,
      engajamento: inf.engajamento !== undefined ? Number(inf.engajamento) : undefined,
      preco_estimado: inf.preco_estimado !== undefined ? Number(inf.preco_estimado) : undefined,
      publico_alvo: inf.publico_alvo || undefined,
      foto_url: inf.foto_url || undefined,
      grupo: inf.grupo || undefined,
      media_valor: inf.media_valor || undefined,
      tag_bet: inf.tag_bet !== undefined ? !!inf.tag_bet : undefined
    }));

    const { created, updated } = await dbBulkInsert(processed);
    res.json({ success: true, created, updated, count: created + updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Platform login (Supabase Auth), with brute-force protection by IP
app.post("/api/admin/login", async (req, res) => {
  const { email, password } = req.body;
  const ip = req.ip || "unknown";

  // Check lockout
  const attempt = loginAttempts[ip];
  if (attempt && attempt.lockUntil > Date.now()) {
    const waitTime = Math.ceil((attempt.lockUntil - Date.now()) / 1000);
    return res.status(429).json({
      success: false,
      error: `Muitas tentativas. Login bloqueado por mais ${waitTime} segundos.`
    });
  }

  const { data, error } = await supabaseAuth.auth.signInWithPassword({ email, password });

  if (!error && data.user) {
    delete loginAttempts[ip];
    const mustChangePassword = !!data.user.app_metadata?.deve_trocar_senha;
    return res.json({ success: true, token: "session_token_supernova_max_rost", mustChangePassword });
  }

  // Record failure
  if (!loginAttempts[ip]) {
    loginAttempts[ip] = { count: 1, lockUntil: 0 };
  } else {
    loginAttempts[ip].count += 1;
  }

  if (loginAttempts[ip].count >= 5) {
    loginAttempts[ip].lockUntil = Date.now() + 300 * 1000; // 5 minute lock
    return res.status(429).json({
      success: false,
      error: "Bloqueado por segurança. Limite de tentativas excedido (5 min de bloqueio)."
    });
  }

  const restAttempts = 5 - loginAttempts[ip].count;
  res.status(401).json({
    success: false,
    error: `Credenciais incorretas. Você tem mais ${restAttempts} tentativas.`
  });
});

// Change own password (Meu Perfil) — verifies the current password via Supabase Auth,
// then sets the new one via the Admin API.
app.post("/api/admin/change-password", async (req, res) => {
  const { email, currentPassword, newPassword } = req.body;

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ success: false, error: "A nova senha deve ter pelo menos 6 caracteres." });
  }

  const { data, error } = await supabaseAuth.auth.signInWithPassword({ email, password: currentPassword });
  if (error || !data.user) {
    return res.status(401).json({ success: false, error: "Senha atual incorreta." });
  }

  const { error: updateError } = await supabaseAuth.auth.admin.updateUserById(data.user.id, { password: newPassword });
  if (updateError) {
    return res.status(500).json({ success: false, error: updateError.message });
  }

  res.json({ success: true, message: "Senha atualizada com sucesso." });
});

// app_metadata.app scopes the shared Supabase project's user list down to accounts that
// belong to this app (only settable via the Admin API, never by the user themselves).
const APP_TAG = "catalogo_influenciadores";

// Create a new team member account (Adicionar Admin) via Supabase Auth Admin API.
// Every account created here is born with deve_trocar_senha: true — accounts that
// existed before this feature are never retroactively flagged (see the one-time backfill
// that only tags them with app_metadata.app, not deve_trocar_senha).
app.post("/api/admin/create-account", async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !email.includes("@")) {
    return res.status(400).json({ success: false, error: "Insira um endereço de e-mail válido." });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ success: false, error: "A senha deve conter pelo menos 6 caracteres." });
  }

  const { data, error } = await supabaseAuth.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { app: APP_TAG, role: role || "Editor", deve_trocar_senha: true }
  });

  if (error) {
    if (error.message.toLowerCase().includes("already been registered") || (error as any).code === "email_exists") {
      return res.status(409).json({ success: false, error: "Já existe uma conta com este e-mail." });
    }
    return res.status(500).json({ success: false, error: error.message });
  }

  res.json({ success: true, user: { id: data.user?.id, email: data.user?.email } });
});

// List team members that belong to this app — filters the shared Supabase project's
// full user list (other Supers apps share this same project) down by app_metadata.app.
app.get("/api/admin/list-accounts", async (_req, res) => {
  const { data, error } = await supabaseAuth.auth.admin.listUsers();
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  const accounts = (data.users as any[])
    .filter(u => u.app_metadata?.app === APP_TAG)
    .map(u => ({
      email: u.email,
      role: u.app_metadata?.role || "Admin",
      deve_trocar_senha: !!u.app_metadata?.deve_trocar_senha,
      created_at: u.created_at
    }))
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  res.json({ success: true, accounts });
});

// Mandatory first-login password change. Re-verifies the current (provisional) password
// via signInWithPassword before allowing the update — same pattern as change-password —
// then sets the new password and clears deve_trocar_senha in one call.
app.post("/api/admin/force-password-change", async (req, res) => {
  const { email, currentPassword, newPassword } = req.body;

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ success: false, error: "A nova senha deve ter pelo menos 6 caracteres." });
  }

  const { data, error } = await supabaseAuth.auth.signInWithPassword({ email, password: currentPassword });
  if (error || !data.user) {
    return res.status(401).json({ success: false, error: "Sessão expirada. Faça login novamente." });
  }

  const { error: updateError } = await supabaseAuth.auth.admin.updateUserById(data.user.id, {
    password: newPassword,
    app_metadata: { ...data.user.app_metadata, deve_trocar_senha: false }
  });
  if (updateError) {
    return res.status(500).json({ success: false, error: updateError.message });
  }

  res.json({ success: true });
});

// Upload/replace own admin profile photo (Meu Perfil) — base64 data URL in the body
app.post("/api/admin/avatar", async (req, res) => {
  try {
    const { email, imageBase64 } = req.body;
    if (!email || !imageBase64) {
      return res.status(400).json({ success: false, error: "Dados de imagem ausentes." });
    }

    const matches = imageBase64.match(/^data:(image\/\w+);base64,(.+)$/);
    if (!matches) {
      return res.status(400).json({ success: false, error: "Formato de imagem inválido." });
    }
    const contentType = matches[1];
    const buffer = Buffer.from(matches[2], "base64");
    const ext = contentType.split("/")[1] || "jpg";
    const cleanEmail = email.replace(/[^a-zA-Z0-9_-]/g, "_");
    const storagePath = `admins/${cleanEmail}.${ext}`;

    const { error: uploadError } = await supabaseStorage.storage
      .from(USER_AVATARS_BUCKET)
      .upload(storagePath, buffer, { contentType, upsert: true });

    if (uploadError) {
      return res.status(500).json({ success: false, error: uploadError.message });
    }

    const { data } = supabaseStorage.storage.from(USER_AVATARS_BUCKET).getPublicUrl(storagePath);
    res.json({ success: true, url: `${data.publicUrl}?t=${Date.now()}` });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// -----------------------------------------------------
// APIFY SYNC ENGINE & RECOVERY (DELEGATED TO INSTAGRAM UPDATER SERVICE)
// -----------------------------------------------------

function triggerSync(res: express.Response) {
  const syncState = getCurrentSyncState();
  if (syncState.isSyncing) {
    return res.status(429).json({ success: false, error: "Uma sincronização já está em andamento." });
  }

  // Trigger background execution
  runApifySync().catch(err => {
    console.error("[BACKGROUND SYNC] Error running background sync:", err);
  });

  res.json({ success: true, message: "Sincronização iniciada com sucesso. Acompanhe o progresso." });
}

// Manual trigger from the admin panel's "Sincronizar" button (client is already gated to
// logged-in admins before this is ever called).
app.post("/api/apify-sync", (req, res) => {
  triggerSync(res);
});

// Vercel Cron hits this daily (see vercel.json). Vercel Cron requests carry
// `Authorization: Bearer <CRON_SECRET>` when that env var is set on the project — required
// here so a public GET can't be used by anyone to burn Apify credits on demand.
app.get("/api/apify-sync", (req, res) => {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ success: false, error: "Não autorizado." });
  }
  triggerSync(res);
});

// Endpoint to fetch current real-time sync status
app.get("/api/sync-status", (req, res) => {
  res.json(getCurrentSyncState());
});

// Endpoint to reset sync state (useful for clearing error screen)
app.post("/api/sync-reset", (req, res) => {
  resetSyncState();
  res.json({ success: true, currentSync: getCurrentSyncState() });
});
