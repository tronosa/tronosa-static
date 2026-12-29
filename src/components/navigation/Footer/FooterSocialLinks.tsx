import site from "@/content/config/site.json";

import { footerLinkVariants } from "./footer.variants";

import {
  footerSocialVariants,
  footerSocialHeadingVariants,
  footerSocialListVariants,
  footerSocialArrowVariants,
} from "./footer-social-links.variants";

type FooterSocialLinksProps = {
  label: string;
};

const platformNames = new Map<string, string>([
  ["instagram.com", "Instagram"],
  ["facebook.com", "Facebook"],
  ["linkedin.com", "LinkedIn"],
  ["youtube.com", "YouTube"],
  ["tiktok.com", "TikTok"],
  ["x.com", "X"],
  ["twitter.com", "X"],
]);

function getPlatformName(href: string): string {
  const hostname = new URL(href).hostname.replace(/^www\./, "");

  return platformNames.get(hostname) ?? hostname;
}

function SocialLinkArrow() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={footerSocialArrowVariants()}
    >
      <path d="M7 17 17 7M7 7h10v10" />
    </svg>
  );
}

export function FooterSocialLinks({ label }: FooterSocialLinksProps) {
  const profiles = [...new Set(site.socialProfiles)];

  if (profiles.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label={label}
      data-footer-social-links
      className={footerSocialVariants()}
    >
      <p className={footerSocialHeadingVariants()}>{label}</p>

      <ul role="list" className={footerSocialListVariants()}>
        {profiles.map((href) => (
          <li key={href}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={footerLinkVariants()}
            >
              <span>{getPlatformName(href)}</span>

              <SocialLinkArrow />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
