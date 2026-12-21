import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from './env.ts';

/**
 * The client of the anon key, held until it is asked for.
 */
let anonClient: SupabaseClient | undefined;

/**
 * The client of the service role key, held until it is asked for.
 */
let serviceRoleClient: SupabaseClient | undefined;

/**
 * Create a Supabase client with the given key.
 * @param key The Supabase key to use for the client.
 * @returns A Supabase client instance.
 */
function createSupabaseClient(key: string): SupabaseClient {
  return createClient(env.SUPABASE_URL, key);
}

/**
 * Supabase client using the anon key.
 * Suitable for read-only operations if RLS is configured appropriately.
 *
 * The client is made when it is asked for and not when this module is
 * loaded. The library of Supabase refuses an address that cannot be reached,
 * and the build of the site loads this module through the routes of the API:
 * a build of the pipeline has no project and no secret, and the build does
 * not need either of them. It is the same rule the client of Gemini follows,
 * and the same one the module of the knowledge follows, which loads this one
 * on demand.
 *
 * @returns The client of the anon key.
 */
export function getSupabaseAnonClient(): SupabaseClient {
  anonClient ??= createSupabaseClient(env.SUPABASE_ANON_KEY);

  return anonClient;
}

/**
 * Supabase client using the service role key.
 * Has full access to the database and should only be used in trusted server-side code.
 *
 * The client is made when it is asked for and not when this module is
 * loaded, for the reason that is written in `getSupabaseAnonClient()`.
 *
 * @returns The client of the service role key.
 */
export function getSupabaseServiceRoleClient(): SupabaseClient {
  serviceRoleClient ??= createSupabaseClient(env.SUPABASE_SERVICE_ROLE_KEY);

  return serviceRoleClient;
}

/**
 * Test the connection by attempting a simple query.
 * @param client The Supabase client to use for the test.
 * @returns A message indicating the connection status.
 */
export async function testSupabaseConnection(client: SupabaseClient): Promise<string> {
  try {
    // Try to query a table that we expect to exist (knowledge_documents) to verify connectivity.
    // If the table doesn't exist yet, we'll get a 42P01 error, which we treat as a successful connection.
    await client.from('knowledge_documents').select('count').limit(1);
    return 'Connected successfully';
  } catch (err) {
    const error = err as { code?: string };
    if (error?.code === '42P01') {
      return 'Connected (knowledge_documents table not yet created)';
    }
    throw err;
  }
}
