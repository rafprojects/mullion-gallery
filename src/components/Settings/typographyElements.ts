/**
 * The text elements Settings > Typography styles (P81-B), in the panel's order.
 * How each is drawn is in `TypographySpecimen.tsx`, beside the component that
 * shows it; an element drawn two ways (Media Caption, Auth Bar Text) is shown
 * the way noted there.
 */

export interface TypographyElementInfo {
  id: string;
  /** English label; translated as `set_typo_<id>`. */
  label: string;
}

/** The site's own text, where Settings knows it; sample text otherwise. */
export interface SpecimenTexts {
  galleryTitle?: string | undefined;
  gallerySubtitle?: string | undefined;
  aboutHeading?: string | undefined;
}

export const TYPOGRAPHY_ELEMENTS: readonly TypographyElementInfo[] = [
  // CardGallery: the gallery's heading and subheading. Labelled Gallery, which is what they style; the ids are the
  // saved keys, so they stay (designer, 2026-11-03).
  { id: 'viewerTitle', label: 'Gallery Title' },
  { id: 'viewerSubtitle', label: 'Gallery Subtitle' },
  // CampaignCard.
  { id: 'cardTitle', label: 'Card Title' },
  { id: 'cardDescription', label: 'Card Description' },
  { id: 'cardCompanyName', label: 'Card Company Name' },
  { id: 'cardMediaCounts', label: 'Card Media Counts' },
  // CampaignViewer.
  { id: 'campaignTitle', label: 'Campaign Title' },
  { id: 'campaignDescription', label: 'Campaign Description' },
  { id: 'campaignDate', label: 'Campaign Date' },
  { id: 'campaignAboutHeading', label: 'Campaign About Heading' },
  { id: 'campaignStatsValue', label: 'Campaign Stats Value' },
  { id: 'campaignStatsLabel', label: 'Campaign Stats Label' },
  // AdapterHeading, above a gallery adapter.
  { id: 'galleryLabel', label: 'Gallery Label' },
  // The carousel's caption; the lightbox draws its caption larger, in white, over black.
  { id: 'mediaCaption', label: 'Media Caption' },
  // The classic bar's text; the minimal bar draws it at xs.
  { id: 'authBarText', label: 'Auth Bar Text' },
  { id: 'accessBadgeText', label: 'Access Badge Text' },
];
