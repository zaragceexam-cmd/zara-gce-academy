import { createClient } from "@/lib/supabase/server";
export default async function Settings(){
 const supabase=await createClient();const {data}=await supabase.from("platform_settings").select("setting_key,setting_value");
 return <><h1>Platform settings</h1><p className="muted">Current commercial defaults. Changes should be made through a restricted admin operation.</p><div className="card" style={{marginTop:18}}>{(data??[]).map(x=><div style={{padding:12,borderBottom:"1px solid #eee"}} key={x.setting_key}><b>{x.setting_key}</b><pre style={{whiteSpace:"pre-wrap"}}>{JSON.stringify(x.setting_value)}</pre></div>)}</div></>;
}
