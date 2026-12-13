"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Loader2, Menu, Mic, Search, Square, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Button, Dialog, DialogBody, DialogContent, DialogHeader, Kbd, Tooltip } from "@/components/ui";
import { LevelMeter, useDictation } from "@/components/voice";
import { ShellProvider, useShell } from "@/components/shell/ShellContext";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { SidebarContent } from "@/components/shell/Sidebar";
import { VoiceCommandDialog } from "@/components/shell/VoiceCommandDialog";
import { RecordingChip } from "@/components/shell/RecordingChip";

interface AppShellProps {
  children: React.ReactNode;
  /** Called after a task is created from a voice/typed command (receives the case id). */
  onTaskCreatedFromVoice?: (caseId: string) => void;
  /** Remove page padding (for full-bleed workspaces such as the case view). */
  flush?: boolean;
}

const COLLAPSE_KEY = "casesaathi_sidebar_collapsed";

function mmss(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Floating bottom-right microphone: speak a command from anywhere. */
function FloatingVoiceCommandButton() {
  const { runCommand, commandBusy } = useShell();
  const d = useDictation({ contextHint: "command", onText: (t) => void runCommand(t) });

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && d.isRecording) {
        void d.cancel();
        return;
      }
      if (e.key === "F6" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (d.isRecording) void d.stop();
        else if (!d.busy && !commandBusy) void d.start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [d, commandBusy]);

  if (d.isRecording) {
    return (
      <div className="fixed bottom-6 right-6 z-40 flex items-center gap-1.5 rounded-full bg-surface p-1.5 shadow-lg ring-1 ring-border">
        <button
          type="button"
          onClick={() => void d.stop()}
          className="flex h-10 items-center gap-2.5 rounded-full bg-danger px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-danger-hover"
          aria-label="Stop and run command"
        >
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-white/70" />
            <span className="relative inline-flex size-2 rounded-full bg-white" />
          </span>
          <span>Listening</span>
          <LevelMeter level={d.level} />
          <span className="tnum text-xs opacity-90">{mmss(d.seconds)}</span>
          <Square className="size-3 fill-current" />
        </button>
        <Tooltip content="Discard" shortcut="Esc">
          <Button variant="ghost" size="icon-sm" className="rounded-full" onClick={() => void d.cancel()} aria-label="Discard recording">
            <X />
          </Button>
        </Tooltip>
      </div>
    );
  }

  const busy = d.busy || commandBusy;
  return (
    <div className="fixed bottom-6 right-6 z-40">
      <Tooltip content="Speak a command, e.g. “Remind me to file the reply in the Patil case by Friday”" shortcut="F6">
        <button
          type="button"
          onClick={() => void d.start()}
          disabled={busy}
          aria-label="Speak a command"
          className={cn(
            "flex size-12 items-center justify-center rounded-full bg-navy text-white shadow-lg ring-1 ring-white/15 transition-all",
            "hover:scale-105 hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            "disabled:pointer-events-none disabled:opacity-60",
          )}
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <Mic className="size-5" />}
        </button>
      </Tooltip>
    </div>
  );
}

function ShortcutsDialog() {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if (!typing && e.key === "?" && !e.metaKey && !e.ctrlKey) setOpen(true);
    };
    window.addEventListener("casesaathi:shortcuts", show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("casesaathi:shortcuts", show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  const rows: [string, string[]][] = [
    ["Search cases and run commands", ["⌘", "K"]],
    ["Run typed text as a command", ["⌘", "↵"]],
    ["Toggle voice command mic", ["F6"]],
    ["Stop dictation and use the text", ["Click mic"]],
    ["Discard dictation", ["Esc"]],
    ["Show this list", ["?"]],
  ];
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent size="sm">
        <DialogHeader title="Keyboard shortcuts" />
        <DialogBody>
          <dl className="divide-y divide-border">
            {rows.map(([label, keys]) => (
              <div key={label} className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-sm text-fg-muted">{label}</dt>
                <dd className="flex gap-1">
                  {keys.map((k) => (
                    <Kbd key={k}>{k}</Kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function TopBar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { setPaletteOpen } = useShell();
  const [isMac, setIsMac] = React.useState(true);
  React.useEffect(() => setIsMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)), []);

  return (
    <header className="sticky top-0 z-30 flex h-topbar shrink-0 items-center gap-3 bg-navy px-4 lg:px-8">
      <Button variant="ghost-on-dark" size="icon-sm" className="lg:hidden" onClick={onOpenMobileNav} aria-label="Open navigation">
        <Menu />
      </Button>
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className={cn(
          "flex h-9 min-w-0 max-w-md flex-1 items-center gap-2.5 rounded-lg bg-white/[0.07] px-3 text-left text-sm text-slate-400 transition-colors",
          "hover:bg-white/[0.11] hover:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30",
        )}
        aria-label="Search cases or run a command"
      >
        <Search className="size-4 shrink-0 text-slate-400" />
        <span className="min-w-0 flex-1 truncate">Search cases or type a command…</span>
        <span className="hidden shrink-0 items-center gap-1 text-2xs text-slate-400 sm:flex">
          <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-sans">{isMac ? "⌘" : "Ctrl"}</kbd>
          <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-sans">K</kbd>
        </span>
      </button>
      <div className="ml-auto flex items-center gap-2">
        <RecordingChip />
      </div>
    </header>
  );
}

function ShellFrame({ children, onTaskCreatedFromVoice, flush }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { preview, closePreview } = useShell();
  // The shell only renders once the person is signed in (client side), so reading the saved choice here cannot mismatch the server.
  const [collapsed, setCollapsed] = React.useState(() => typeof window !== "undefined" && localStorage.getItem(COLLAPSE_KEY) === "1");
  const [mobileOpen, setMobileOpen] = React.useState(false);
  React.useEffect(() => setMobileOpen(false), [pathname]);

  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });
  };

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 transition-[width] duration-200 lg:block",
          collapsed ? "w-sidebar-collapsed" : "w-sidebar",
        )}
      >
        <React.Suspense fallback={<div className="h-full bg-navy" />}>
          <SidebarContent collapsed={collapsed} onToggle={toggle} />
        </React.Suspense>
      </aside>

      {/* Mobile / tablet navigation */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-navy-950/50 data-[state=open]:animate-in data-[state=open]:fade-in-0 lg:hidden" />
          <DialogPrimitive.Content
            className="fixed inset-y-0 left-0 z-50 w-sidebar shadow-xl outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-left lg:hidden"
            aria-describedby={undefined}
          >
            <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
            <React.Suspense fallback={<div className="h-full bg-navy" />}>
              <SidebarContent collapsed={false} onNavigate={() => setMobileOpen(false)} />
            </React.Suspense>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMobileNav={() => setMobileOpen(true)} />
        <main id="main" className={cn("min-w-0 flex-1", !flush && "px-4 py-6 lg:px-8 lg:py-8")}>
          {flush ? children : <div className="animate-in fade-in-0 duration-200">{children}</div>}
        </main>
      </div>

      <CommandPalette />
      <ShortcutsDialog />
      <FloatingVoiceCommandButton />
      <VoiceCommandDialog
        preview={preview}
        onClose={closePreview}
        onSaved={(caseId) => {
          if (onTaskCreatedFromVoice) onTaskCreatedFromVoice(caseId);
          else router.refresh();
        }}
      />
    </div>
  );
}

export default function AppShell(props: AppShellProps) {
  const { user } = useAuth();
  return (
    <ShellProvider>
      {user ? <ShellFrame {...props} /> : <>{props.children}</>}
    </ShellProvider>
  );
}

export { useShell } from "@/components/shell/ShellContext";
