-- Preserve the existing narrow column allowlist; only linking on insert is new.
-- CLI-created migration filename aligned to the remote MCP receipt version.
grant insert(context_key) on public.posts to authenticated;
