import { Article } from "@/components/Site";
export const metadata = {
  title: "Windows Desktop Assistant",
  alternates: { canonical: "/download" },
};
export default function Page() {
  return (
    <Article
      title="Windows Desktop Assistant"
      sections={[
        "01   Get the source|Download the source archive and extract it on Windows. Install Python 3.13 with Tcl/Tk and open PowerShell in the extracted folder.",
        "02   Build locally|Run .\\build.ps1 and start dist\\Tovaro.exe. Optionally run .\\install.ps1 to add a Start menu shortcut. This is a local build. No signed installer is distributed here.",
        "03   Pair and approve|Enter your HTTPS site address and a fresh pairing code from Studio. Approve only actions you recognize. Press Ctrl+Alt+Esc to stop locally, or revoke the device from Studio.",
      ]}
    ></Article>
  );
}
