import { action, Action } from 'easy-peasy';

export type QuickLinkIcon = 'discord' | 'billing' | 'status' | 'support' | 'website' | 'docs';

export type SiteNoticeType = 'announcement' | 'warning' | 'outage' | 'maintenance';

export interface SiteNotice {
    enabled: boolean;
    type: SiteNoticeType;
    message: string;
    link_text: string;
    link_url: string;
    starts_at: string;
    ends_at: string;
    sticky: boolean;
    audience: 'all' | 'admins';
}

export interface QuickLink {
    title: string;
    subtitle: string;
    url: string;
    icon: QuickLinkIcon;
}

export interface Hero {
    enabled: boolean;
    title: string;
    subtitle: string;
    image: string;
    button_text: string;
    button_url: string;
}

export interface Maintenance {
    enabled: boolean;
    lock: boolean;
    title: string;
    message: string;
    starts_at: string;
    ends_at: string;
}

export interface FooterLink {
    label: string;
    url: string;
}

export interface Footer {
    enabled: boolean;
    text: string;
    links: FooterLink[];
}

export type SocialPlatform = 'discord' | 'youtube' | 'x' | 'github' | 'instagram' | 'tiktok' | 'reddit';

export interface Social {
    platform: SocialPlatform;
    url: string;
}

export interface SupportButton {
    enabled: boolean;
    label: string;
    url: string;
}

export interface StatusButton {
    enabled: boolean;
    text: string;
    url: string;
}

export interface Changelog {
    enabled: boolean;
    version: string;
    title: string;
    body: string;
}

export interface LoginAppearance {
    heading: string;
    subtitle: string;
    background: string;
}

export interface FeatureSwitches {
    plugins: boolean;
    versions: boolean;
    quick_links: boolean;
    status_filter: boolean;
    node_filter: boolean;
    server_resources: boolean;
    server_sort: 'default' | 'name' | 'node';
}

export interface CustomCode {
    css: string;
    head: string;
}

// Set in Admin -> Settings -> Appearance. Empty strings mean "use the theme's default".
export interface Appearance {
    logo: string;
    accent?: string;
    notice?: SiteNotice;
    hero?: Hero;
    maintenance?: Maintenance;
    footer?: Footer;
    socials?: Social[];
    support?: SupportButton;
    status?: StatusButton;
    changelog?: Changelog;
    login?: LoginAppearance;
    features?: FeatureSwitches;
    banners: Partial<Record<string, string>>;
    links: QuickLink[];
    custom?: CustomCode;
}

export interface SiteSettings {
    appearance?: Appearance;
    name: string;
    locale: string;
    recaptcha: {
        enabled: boolean;
        siteKey: string;
    };
}

export interface SettingsStore {
    data?: SiteSettings;
    setSettings: Action<SettingsStore, SiteSettings>;
}

const settings: SettingsStore = {
    data: undefined,

    setSettings: action((state, payload) => {
        state.data = payload;
    }),
};

export default settings;
