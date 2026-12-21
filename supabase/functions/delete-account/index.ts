// In-app account deletion (required by Apple guideline 5.1.1(v)). Deleting the auth user cascades
// to every table, because each row references auth.users with ON DELETE CASCADE.
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!jwt) return new Response('unauthorised', { status: 401 });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await admin.auth.getUser(jwt);
  if (error || !data.user) return new Response('unauthorised', { status: 401 });
  const { error: delErr } = await admin.auth.admin.deleteUser(data.user.id);
  if (delErr) return new Response(delErr.message, { status: 500 });
  return Response.json({ deleted: true });
});
