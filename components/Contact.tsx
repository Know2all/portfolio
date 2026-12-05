"use client";
import { Fragment, useState } from "react";
import { CONTACT, VIDEOS } from "@/lib/data";
import { useAutoplayVideo } from "@/lib/hooks";
import {
  formatPhoneHref,
  isExternalHttpUrl,
  type ContactInfo,
} from "@/lib/portfolio-schema";

interface DisplaySocialLink {
  label: string;
  url: string;
  external: boolean;
}

export default function Contact({
  contact = CONTACT,
}: {
  contact?: ContactInfo;
}) {
  const [copied, setCopied] = useState(false);
  const [muted] = useState(true);
  const [videoRef] = useAutoplayVideo<HTMLVideoElement>();

  const email = contact.email.trim();
  const phone = contact.phone?.trim() ?? "";
  const phoneHref = formatPhoneHref(phone);
  const resume = contact.resume.trim();
  const hasResume = resume.length > 0;
  const resumeExternal = hasResume && isExternalHttpUrl(resume);

  const socialLinks: DisplaySocialLink[] = [];
  if (contact.linkedin.trim()) {
    const url = contact.linkedin.trim();
    socialLinks.push({ label: "LinkedIn", url, external: isExternalHttpUrl(url) });
  }
  if (contact.github.trim()) {
    const url = contact.github.trim();
    socialLinks.push({ label: "GitHub", url, external: isExternalHttpUrl(url) });
  }
  if (contact.socials) {
    for (const item of contact.socials) {
      const label = item.label.trim();
      const url = item.url.trim();
      if (label && isExternalHttpUrl(url)) {
        socialLinks.push({ label, url, external: true });
      }
    }
  }

  const copy = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access may be blocked by browser permissions.
    }
  };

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
            {email && (
              <a href={`mailto:${email}`} className="btn-primary">
                Email Anwar ↗
              </a>
            )}
            {hasResume && (
              <a
                href={resume}
                {...(resumeExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="btn-ghost bg-background/70"
              >
                Download resume
              </a>
            )}
            {email && (
              <button type="button" onClick={copy} className="btn-ghost bg-background/70" aria-live="polite">
                {copied ? "Copied" : "Copy email"}
              </button>
            )}
          </div>
          {phone && phoneHref && (
            <p className="mt-6 text-sm text-ink/80">
              <span className="mr-2 font-mono text-xs uppercase tracking-[0.12em] text-outline">
                Phone
              </span>
              <a
                href={phoneHref}
                className="font-mono text-ink underline decoration-line underline-offset-4 transition-colors hover:text-primary"
              >
                {phone}
              </a>
            </p>
          )}
          {socialLinks.length > 0 && (
            <p className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink/65">
              {socialLinks.map((item, idx) => (
                <Fragment key={`${item.label}-${item.url}-${idx}`}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <a
                    className="underline hover:text-primary"
                    href={item.url}
                    {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    {item.label}
                  </a>
                </Fragment>
              ))}
            </p>
          )}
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
