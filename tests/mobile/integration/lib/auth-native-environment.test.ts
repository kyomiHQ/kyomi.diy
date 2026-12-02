// Real Better Auth/native plugin with a Nitro-like absence of browser body/request classes.
// A subprocess keeps the main test runtime and other test files' globals untouched.
import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
test("real native client signs in and replays cookies without Request/FormData/Blob/Response globals", async () => {
  const temporary = await mkdtemp(join(tmpdir(), "pages-native-auth-env-"));
  try {
    const client = import.meta.resolve("better-auth/client");
    const plugin = resolve(import.meta.dir, "../../../../apps/mobile/src/lib/auth-client.ts");
    const source = `
   const ResponseConstructor=globalThis.Response;
   for(const key of ['Request','FormData','Blob','Response'])delete globalThis[key];
   const {createAuthClient}=await import(${JSON.stringify(client)});
   const {nativeAuthClient,cookieHeader}=await import(${JSON.stringify(plugin)});
   const stored=new Map();const seen=[];
   const auth=createAuthClient({baseURL:'https://api.pages.test',plugins:[nativeAuthClient({getCredential:key=>stored.get(key),setCredential:(key,value)=>stored.set(key,value),removeCredential:key=>stored.delete(key)})],fetchOptions:{customFetchImpl:async(url,init)=>{seen.push({url:String(url),cookie:new Headers(init?.headers).get('cookie'),body:init?.body});return new ResponseConstructor(JSON.stringify({success:true}),{headers:{'content-type':'application/json','set-cookie':'better-auth.session_token=fixture-session; Path=/; HttpOnly'}})}}});
   await auth.$fetch('/oauth/token',{method:'POST',body:{code:'fixture-code'}});
   await auth.$fetch('/get-session');
   if(seen[1].cookie!=='better-auth.session_token=fixture-session')throw Error('Native cookie replay failed');
   if(JSON.parse(seen[0].body).code!=='fixture-code')throw Error('Native JSON request body changed');
   if(cookieHeader(stored.get('better-auth_cookie'))!=='better-auth.session_token=fixture-session')throw Error('Native session persistence failed');
   const mountedAt=seen.length;
   const stop=auth.$store.atoms.session.subscribe(()=>{});
   for(let attempt=0;attempt<100&&!seen.slice(mountedAt).some(request=>request.url.endsWith('/get-session'));attempt++)await new Promise(resolve=>setTimeout(resolve,10));
   stop();
   if(!seen.slice(mountedAt).some(request=>request.url.endsWith('/get-session')))throw Error('No-DOM native session mount never refetched');
   console.log('PASS_NATIVE_AUTH_WITHOUT_BROWSER_GLOBALS');`;
    const child = Bun.spawn([process.execPath, "--eval", source], {
      cwd: temporary,
      env: {},
      stdout: "pipe",
      stderr: "pipe",
    });
    const [status, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    expect({ status, stderr }).toEqual({ status: 0, stderr: "" });
    expect(stdout).toContain("PASS_NATIVE_AUTH_WITHOUT_BROWSER_GLOBALS");
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
});
