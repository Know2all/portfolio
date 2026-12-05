"use client";
import { useState } from "react";
import { CONTACT, VIDEOS } from "@/lib/data";
import { useAutoplayVideo } from "@/lib/hooks";
export default function Contact() {
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoRef] = useAutoplayVideo<HTMLVideoElement>();
  const copy = async () => { try { await navigator.clipboard.writeText(CONTACT.email); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { } };
  return (
    <section id="contact" className="relative isolate min-h-screen overflow-hidden bg-background">
      <video
        ref={videoRef}
        src={VIDEOS.contact}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background/80 via-transparent to-transparent" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t from-background/90 to-transparent" aria-hidden="true" />
      <div className="wrap flex min-h-screen flex-col justify-between py-8 md:py-12">
        <div className="flex items-start justify-between gap-5">
          <p className="label text-ink">Final frame · Let&apos;s work together</p>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-background/45 px-4 py-2 text-xs text-ink backdrop-blur-md">
            <i className="h-2 w-2 rounded-full bg-primary" /> Available for collaboration
          </span>
        </div>

        <div className="max-w-[430px] pb-6 [text-shadow:0_2px_24px_rgba(0,0,0,0.8)]">
          <p className="label mb-4 text-secondary">Start a conversation</p>
          <h2 className="headline">Have an intelligent system worth building?</h2>
          <p className="mt-5 max-w-[58ch] text-lg text-ink/80">Open to full-stack engineering roles, AI product collaborations, and ambitious digital experiences.</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <a href={`mailto:${CONTACT.email}`} className="btn-primary">Email Anwar ↗</a>
            <a href={CONTACT.resume} className="btn-ghost bg-background/70">Download resume</a>
            <button type="button" onClick={copy} className="btn-ghost bg-background/70" aria-live="polite">{copied ? "Copied" : "Copy email"}</button>
          </div>
          <p className="mt-7 text-sm text-ink/65"><a className="underline hover:text-primary" href={CONTACT.linkedin}>LinkedIn</a> · <a className="underline hover:text-primary" href={CONTACT.github}>GitHub</a></p>
        </div>

        <footer className="flex flex-wrap items-center gap-3 border-t border-white/20 pt-5 text-sm text-ink/70">
          <span>© Anwar Mydheen K.</span>
          <div className="ml-auto flex gap-2">
            <a href="#hero" className="btn-ghost bg-background/55 !min-h-10 !px-4">Top ↑</a>
          </div>
        </footer>
      </div>
    </section>
  );
}
