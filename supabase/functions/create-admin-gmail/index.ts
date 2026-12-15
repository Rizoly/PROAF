import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function resposta(status: number, body: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function cpfValido(valor: string) {
  const cpf = valor.replace(/\D/g, "");
  if (cpf.length !== 11 || /^([0-9])\1+$/.test(cpf)) return false;
  const digito = (base: string, pesoInicial: number) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (pesoInicial - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(cpf.slice(0, 9), 10) === Number(cpf[9]) && digito(cpf.slice(0, 10), 11) === Number(cpf[10]);
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return resposta(405, { error: "Método não permitido." });

  const codigoSecreto = Deno.env.get("PROAF_ADMIN_SIGNUP_CODE");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  let secretKeys: { default?: string } = {};
  try {
    secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
  } catch {
    console.error("A configuração das chaves secret do Supabase não é válida.");
  }
  const serviceRoleKey = secretKeys.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!codigoSecreto || !supabaseUrl || !serviceRoleKey) {
    console.error("Configure PROAF_ADMIN_SIGNUP_CODE e as credenciais padrão do Supabase.");
    return resposta(500, { error: "Cadastro administrativo indisponível." });
  }

  let body: { nome?: unknown; email?: unknown; cpf?: unknown; senha?: unknown; codigo?: unknown };
  try {
    body = await request.json();
  } catch {
    return resposta(400, { error: "Dados inválidos." });
  }

  const nome = typeof body.nome === "string" ? body.nome.trim().replace(/\s+/g, " ") : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const cpf = typeof body.cpf === "string" ? body.cpf.trim() : "";
  const senha = typeof body.senha === "string" ? body.senha : "";
  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: allowed, error: limitError } = await admin.rpc("proaf_allow_admin_signup_attempt", {
    p_client_ip: clientIp,
  });
  if (limitError) {
    console.error("Não foi possível verificar o limite de tentativas:", limitError.message);
    return resposta(500, { error: "Cadastro administrativo indisponível." });
  }
  if (!allowed) return resposta(429, { error: "Muitas tentativas. Tente novamente daqui a uma hora." });

  if (body.codigo !== codigoSecreto) return resposta(403, { error: "Código de administrador inválido." });
  if (!email.endsWith("@gmail.com")) return resposta(400, { error: "Use um endereço Gmail para este cadastro." });
  if (nome.length < 5 || nome.split(" ").filter(Boolean).length < 2) {
    return resposta(400, { error: "Informe seu nome completo." });
  }
  if (!cpfValido(cpf)) return resposta(400, { error: "Informe um CPF válido." });
  if (senha.length < 6) return resposta(400, { error: "A senha deve ter pelo menos 6 caracteres." });

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
    // O gatilho do banco cria contas Gmail como professor por padrão.
    user_metadata: { nome, cpf, funcao: "professor" },
  });
  if (error) {
    if (/already|registered|exists/i.test(error.message)) {
      return resposta(409, { error: "Este e-mail já está cadastrado. Entre na sua conta ou use outro e-mail." });
    }
    console.error("Não foi possível criar administrador:", error.message);
    return resposta(400, { error: "Não foi possível criar a conta. Confira os dados e tente novamente." });
  }

  const { error: clearError } = await admin.rpc("proaf_clear_admin_signup_attempts", {
    p_client_ip: clientIp,
  });
  if (clearError) console.error("Não foi possível limpar as tentativas:", clearError.message);

  const { error: profileError } = await admin
    .from("profiles")
    .update({ papel: "admin" })
    .eq("id", data.user.id);
  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id);
    console.error("Não foi possível promover o perfil administrativo:", profileError.message);
    return resposta(500, { error: "Não foi possível concluir o cadastro. Tente novamente." });
  }

  return resposta(201, { ok: "Conta criada." });
});
