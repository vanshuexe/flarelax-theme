<?php

namespace Pterodactyl\Services\Helpers;

use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

/**
 * Theme appearance settings (branding, notices, dashboard widgets and access), edited in
 * Admin -> Settings -> Appearance and stored as one JSON value in the settings table.
 */
class ThemeAppearance
{
    public const SETTING_KEY = 'theme::appearance';

    public const MAX_LINKS = 4;

    public const MAX_FOOTER_LINKS = 3;

    public const MAX_SOCIALS = 6;

    public const NOTICE_TYPES = [
        'announcement' => 'Announcement',
        'warning' => 'Warning',
        'outage' => 'Outage',
        'maintenance' => 'Maintenance',
    ];

    public const CATEGORIES = [
        'minecraft' => 'Minecraft',
        'game' => 'Game servers',
        'discord-bot' => 'Discord bots',
        'generic' => 'Other servers',
    ];

    public const ICONS = [
        'discord' => 'Discord',
        'billing' => 'Billing',
        'status' => 'Status',
        'support' => 'Support',
        'website' => 'Website',
        'docs' => 'Docs',
    ];

    public const SOCIALS = [
        'discord' => 'Discord',
        'youtube' => 'YouTube',
        'x' => 'X / Twitter',
        'github' => 'GitHub',
        'instagram' => 'Instagram',
        'tiktok' => 'TikTok',
        'reddit' => 'Reddit',
    ];

    // Accent presets. The panel builds the full colour scale from these base colours.
    public const ACCENTS = [
        '' => ['label' => 'FlareLax Blue', 'color' => '#016efc'],
        'violet' => ['label' => 'Violet', 'color' => '#8b5cf6'],
        'indigo' => ['label' => 'Indigo', 'color' => '#6366f1'],
        'emerald' => ['label' => 'Emerald', 'color' => '#10b981'],
        'cyan' => ['label' => 'Cyan', 'color' => '#06b6d4'],
        'rose' => ['label' => 'Rose', 'color' => '#f43f5e'],
        'amber' => ['label' => 'Amber', 'color' => '#f59e0b'],
        'orange' => ['label' => 'Orange', 'color' => '#f97316'],
    ];

    // The exact FlareLax palette, used when no accent is chosen.
    private const DEFAULT_PALETTE = [
        50 => '234 243 255',
        100 => '215 232 255',
        200 => '179 211 255',
        300 => '127 182 255',
        400 => '74 149 255',
        500 => '1 110 252',
        600 => '0 87 244',
        700 => '0 71 209',
        800 => '0 58 168',
        900 => '0 47 133',
        950 => '0 29 82',
    ];

    public function __construct(private SettingsRepositoryInterface $settings)
    {
    }

    public static function defaults(): array
    {
        return [
            'logo' => '',
            'accent' => '',
            'notice' => [
                'enabled' => false,
                'type' => 'announcement',
                'message' => '',
                'link_text' => '',
                'link_url' => '',
                'starts_at' => '',
                'ends_at' => '',
                'sticky' => false,
                'audience' => 'all',
            ],
            'hero' => [
                'enabled' => false,
                'title' => '',
                'subtitle' => '',
                'image' => '',
                'button_text' => '',
                'button_url' => '',
            ],
            'maintenance' => [
                'enabled' => false,
                'lock' => false,
                'title' => 'Scheduled maintenance',
                'message' => 'We are making some improvements and will be back shortly.',
                'starts_at' => '',
                'ends_at' => '',
            ],
            'footer' => [
                'enabled' => false,
                'text' => '',
                'links' => [],
            ],
            'socials' => [],
            'support' => [
                'enabled' => false,
                'label' => 'Need help?',
                'url' => '',
            ],
            'status' => [
                'enabled' => false,
                'text' => 'Status',
                'url' => '',
            ],
            'changelog' => [
                'enabled' => false,
                'version' => '',
                'title' => 'What\'s new',
                'body' => '',
            ],
            'login' => [
                'heading' => '',
                'subtitle' => '',
                'background' => '',
            ],
            'features' => [
                'plugins' => true,
                'versions' => true,
                'quick_links' => true,
                'status_filter' => true,
                'node_filter' => true,
                'server_resources' => true,
                'server_sort' => 'default',
            ],
            'banners' => array_fill_keys(array_keys(self::CATEGORIES), ''),
            'links' => [],
            'custom' => [
                'css' => '',
                'head' => '',
            ],
        ];
    }

    /**
     * The saved appearance, cleaned. Falls back to the defaults if nothing is saved yet
     * or the settings table cannot be read.
     */
    public function get(): array
    {
        try {
            $raw = $this->settings->get(self::SETTING_KEY);
        } catch (\Throwable) {
            return self::defaults();
        }

        $decoded = is_string($raw) ? json_decode($raw, true) : null;
        [$clean] = self::sanitize(is_array($decoded) ? $decoded : []);

        return $clean;
    }

    /**
     * Validate and store the appearance. Returns a list of problems; nothing is saved if
     * the list is not empty.
     *
     * @throws \Pterodactyl\Exceptions\Model\DataValidationException
     */
    public function save(array $input): array
    {
        [$clean, $errors] = self::sanitize($input);
        if (empty($errors)) {
            $this->settings->set(self::SETTING_KEY, json_encode($clean, JSON_UNESCAPED_SLASHES));
        }

        return $errors;
    }

    /**
     * @return array{0: array, 1: string[]}
     */
    public static function sanitize(array $input): array
    {
        $errors = [];
        $clean = self::defaults();

        $clean['logo'] = self::imageUrl($input['logo'] ?? '', 'Logo', $errors);
        $accentKey = (string) ($input['accent'] ?? '');
        $clean['accent'] = array_key_exists($accentKey, self::ACCENTS) ? $accentKey : '';

        $notice = is_array($input['notice'] ?? null) ? $input['notice'] : [];
        $enabled = self::boolean($notice['enabled'] ?? false);
        $type = (string) ($notice['type'] ?? 'announcement');
        $message = trim((string) ($notice['message'] ?? ''));
        $linkText = trim((string) ($notice['link_text'] ?? ''));
        $linkUrl = trim((string) ($notice['link_url'] ?? ''));
        $noticeStart = self::dateTime($notice['starts_at'] ?? '', 'Notice start', $errors);
        $noticeEnd = self::dateTime($notice['ends_at'] ?? '', 'Notice end', $errors);

        if ($noticeStart !== '' && $noticeEnd !== '' && $noticeEnd < $noticeStart) {
            $errors[] = 'The site notice end time must be after the start time.';
        }
        if ($enabled && $message === '') {
            $errors[] = 'Site notice needs a message when it is enabled.';
        }
        if ($linkUrl !== '' && !self::isLink($linkUrl)) {
            $errors[] = 'Site notice link must start with https://, http:// or /.';
            $linkUrl = '';
        }
        if ($linkText !== '' && $linkUrl === '') {
            $errors[] = 'Site notice link text needs a link URL.';
        }

        $clean['notice'] = [
            'enabled' => $enabled,
            'type' => array_key_exists($type, self::NOTICE_TYPES) ? $type : 'announcement',
            'message' => mb_substr($message, 0, 240),
            'link_text' => $linkText === '' && $linkUrl !== '' ? 'Learn more' : mb_substr($linkText, 0, 40),
            'link_url' => $linkUrl,
            'starts_at' => $noticeStart,
            'ends_at' => $noticeEnd,
            'sticky' => self::boolean($notice['sticky'] ?? false),
            'audience' => ($notice['audience'] ?? 'all') === 'admins' ? 'admins' : 'all',
        ];

        $hero = is_array($input['hero'] ?? null) ? $input['hero'] : [];
        $clean['hero'] = [
            'enabled' => self::boolean($hero['enabled'] ?? false),
            'title' => mb_substr(trim((string) ($hero['title'] ?? '')), 0, 80),
            'subtitle' => mb_substr(trim((string) ($hero['subtitle'] ?? '')), 0, 160),
            'image' => self::imageUrl($hero['image'] ?? '', 'Hero image', $errors),
            'button_text' => mb_substr(trim((string) ($hero['button_text'] ?? '')), 0, 40),
            'button_url' => self::link($hero['button_url'] ?? '', 'Hero button link', $errors),
        ];
        if ($clean['hero']['button_text'] !== '' && $clean['hero']['button_url'] === '') {
            $errors[] = 'The hero button needs a link when button text is set.';
        }

        $maintenance = is_array($input['maintenance'] ?? null) ? $input['maintenance'] : [];
        $maintenanceStart = self::dateTime($maintenance['starts_at'] ?? '', 'Maintenance start', $errors);
        $maintenanceEnd = self::dateTime($maintenance['ends_at'] ?? '', 'Maintenance end', $errors);
        if ($maintenanceStart !== '' && $maintenanceEnd !== '' && $maintenanceEnd < $maintenanceStart) {
            $errors[] = 'The maintenance end time must be after the start time.';
        }
        $clean['maintenance'] = [
            'enabled' => self::boolean($maintenance['enabled'] ?? false),
            'lock' => self::boolean($maintenance['lock'] ?? false),
            'title' => mb_substr(trim((string) ($maintenance['title'] ?? '')), 0, 80) ?: 'Scheduled maintenance',
            'message' => mb_substr(trim((string) ($maintenance['message'] ?? '')), 0, 240)
                ?: 'We are making some improvements and will be back shortly.',
            'starts_at' => $maintenanceStart,
            'ends_at' => $maintenanceEnd,
        ];

        $footer = is_array($input['footer'] ?? null) ? $input['footer'] : [];
        $clean['footer'] = [
            'enabled' => self::boolean($footer['enabled'] ?? false),
            'text' => mb_substr(trim((string) ($footer['text'] ?? '')), 0, 240),
            'links' => [],
        ];
        $footerLinks = is_array($footer['links'] ?? null) ? array_values($footer['links']) : [];
        foreach (array_slice($footerLinks, 0, self::MAX_FOOTER_LINKS) as $index => $link) {
            if (!is_array($link)) {
                continue;
            }
            $label = trim((string) ($link['label'] ?? ''));
            $url = trim((string) ($link['url'] ?? ''));
            if ($label === '' && $url === '') {
                continue;
            }
            if ($label === '' || !self::isLink($url)) {
                $errors[] = 'Footer link ' . ($index + 1) . ' needs a label and a valid link.';
                continue;
            }
            $clean['footer']['links'][] = ['label' => mb_substr($label, 0, 30), 'url' => $url];
        }

        $socials = is_array($input['socials'] ?? null) ? array_values($input['socials']) : [];
        foreach (array_slice($socials, 0, self::MAX_SOCIALS) as $index => $social) {
            if (!is_array($social)) {
                continue;
            }
            $platform = (string) ($social['platform'] ?? '');
            $url = trim((string) ($social['url'] ?? ''));
            if ($url === '') {
                continue;
            }
            if (!array_key_exists($platform, self::SOCIALS) || !self::isLink($url)) {
                $errors[] = 'Social link ' . ($index + 1) . ' needs a known network and a valid link.';
                continue;
            }
            $clean['socials'][] = ['platform' => $platform, 'url' => $url];
        }

        $support = is_array($input['support'] ?? null) ? $input['support'] : [];
        $clean['support'] = [
            'enabled' => self::boolean($support['enabled'] ?? false),
            'label' => mb_substr(trim((string) ($support['label'] ?? '')), 0, 40) ?: 'Need help?',
            'url' => self::link($support['url'] ?? '', 'Support button link', $errors),
        ];
        if ($clean['support']['enabled'] && $clean['support']['url'] === '') {
            $errors[] = 'The support button needs a link when it is enabled.';
        }

        $status = is_array($input['status'] ?? null) ? $input['status'] : [];
        $clean['status'] = [
            'enabled' => self::boolean($status['enabled'] ?? false),
            'text' => mb_substr(trim((string) ($status['text'] ?? '')), 0, 40) ?: 'Status',
            'url' => self::link($status['url'] ?? '', 'Status button link', $errors),
        ];
        if ($clean['status']['enabled'] && $clean['status']['url'] === '') {
            $errors[] = 'The status button needs a link when it is enabled.';
        }

        $changelog = is_array($input['changelog'] ?? null) ? $input['changelog'] : [];
        $clean['changelog'] = [
            'enabled' => self::boolean($changelog['enabled'] ?? false),
            'version' => mb_substr(trim((string) ($changelog['version'] ?? '')), 0, 40),
            'title' => mb_substr(trim((string) ($changelog['title'] ?? '')), 0, 80) ?: 'What\'s new',
            'body' => mb_substr(trim((string) ($changelog['body'] ?? '')), 0, 4000),
        ];
        if ($clean['changelog']['enabled'] && $clean['changelog']['body'] === '') {
            $errors[] = 'The changelog needs some text when it is enabled.';
        }

        $login = is_array($input['login'] ?? null) ? $input['login'] : [];
        $clean['login'] = [
            'heading' => mb_substr(trim((string) ($login['heading'] ?? '')), 0, 80),
            'subtitle' => mb_substr(trim((string) ($login['subtitle'] ?? '')), 0, 160),
            'background' => self::imageUrl($login['background'] ?? '', 'Login background', $errors),
        ];

        $features = is_array($input['features'] ?? null) ? $input['features'] : [];
        $feature = fn (string $key): bool => array_key_exists($key, $features)
            ? self::boolean($features[$key])
            : true;
        $sort = (string) ($features['server_sort'] ?? 'default');
        $clean['features'] = [
            'plugins' => $feature('plugins'),
            'versions' => $feature('versions'),
            'quick_links' => $feature('quick_links'),
            'status_filter' => $feature('status_filter'),
            'node_filter' => $feature('node_filter'),
            'server_resources' => $feature('server_resources'),
            'server_sort' => in_array($sort, ['default', 'name', 'node'], true) ? $sort : 'default',
        ];

        $banners = is_array($input['banners'] ?? null) ? $input['banners'] : [];
        foreach (self::CATEGORIES as $key => $label) {
            $clean['banners'][$key] = self::imageUrl($banners[$key] ?? '', "$label banner", $errors);
        }

        $links = is_array($input['links'] ?? null) ? array_values($input['links']) : [];
        foreach (array_slice($links, 0, self::MAX_LINKS) as $index => $link) {
            if (!is_array($link)) {
                continue;
            }

            $title = trim((string) ($link['title'] ?? ''));
            $subtitle = trim((string) ($link['subtitle'] ?? ''));
            $url = trim((string) ($link['url'] ?? ''));
            $icon = (string) ($link['icon'] ?? '');
            $number = $index + 1;

            if ($title === '' && $url === '') {
                continue;
            }
            if ($title === '' || $url === '') {
                $errors[] = "Quick link $number needs both a title and a link.";
                continue;
            }
            if (!self::isHttpUrl($url)) {
                $errors[] = "Quick link $number must be a full link starting with https:// or http://.";
                continue;
            }

            $clean['links'][] = [
                'title' => mb_substr($title, 0, 40),
                'subtitle' => mb_substr($subtitle, 0, 60),
                'url' => $url,
                'icon' => array_key_exists($icon, self::ICONS) ? $icon : 'website',
            ];
        }

        $custom = is_array($input['custom'] ?? null) ? $input['custom'] : [];
        $clean['custom'] = [
            'css' => mb_substr((string) ($custom['css'] ?? ''), 0, 20000),
            'head' => mb_substr((string) ($custom['head'] ?? ''), 0, 20000),
        ];

        return [$clean, $errors];
    }

    /**
     * The RGB palette for the chosen accent, for injection as CSS variables.
     *
     * @return array<int, string>
     */
    public static function palette(string $accent): array
    {
        if ($accent === '' || !array_key_exists($accent, self::ACCENTS)) {
            return self::DEFAULT_PALETTE;
        }

        return self::buildPalette(self::ACCENTS[$accent]['color']);
    }

    /**
     * Whether the panel should currently be locked for non-admins.
     */
    public static function maintenanceActive(array $appearance): bool
    {
        $maintenance = $appearance['maintenance'] ?? [];
        if (!self::boolean($maintenance['lock'] ?? false)) {
            return false;
        }

        $now = time();
        $starts = !empty($maintenance['starts_at']) ? strtotime((string) $maintenance['starts_at']) : false;
        $ends = !empty($maintenance['ends_at']) ? strtotime((string) $maintenance['ends_at']) : false;

        if ($starts !== false && $now < $starts) {
            return false;
        }
        if ($ends !== false && $now >= $ends) {
            return false;
        }

        return true;
    }

    /**
     * @return array<int, string>
     */
    private static function buildPalette(string $hex): array
    {
        $hex = ltrim($hex, '#');
        if (strlen($hex) !== 6) {
            return self::DEFAULT_PALETTE;
        }

        $base = [hexdec(substr($hex, 0, 2)), hexdec(substr($hex, 2, 2)), hexdec(substr($hex, 4, 2))];
        $white = [255, 255, 255];
        $black = [0, 0, 0];

        $mix = function (float $amount, array $target) use ($base): string {
            $parts = [];
            foreach ($base as $i => $value) {
                $parts[] = (int) round($value + ($target[$i] - $value) * $amount);
            }

            return implode(' ', $parts);
        };

        return [
            50 => $mix(0.94, $white),
            100 => $mix(0.86, $white),
            200 => $mix(0.70, $white),
            300 => $mix(0.48, $white),
            400 => $mix(0.24, $white),
            500 => $mix(0.0, $white),
            600 => $mix(0.12, $black),
            700 => $mix(0.30, $black),
            800 => $mix(0.48, $black),
            900 => $mix(0.64, $black),
            950 => $mix(0.82, $black),
        ];
    }

    private static function boolean(mixed $value): bool
    {
        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }

    private static function dateTime(mixed $value, string $label, array &$errors): string
    {
        $value = trim((string) $value);
        if ($value === '') {
            return '';
        }

        $timestamp = strtotime($value);
        if ($timestamp === false) {
            $errors[] = "$label is not a valid date and time.";

            return '';
        }

        return date('Y-m-d\TH:i', $timestamp);
    }

    private static function link(mixed $value, string $label, array &$errors): string
    {
        $value = trim((string) $value);
        if ($value === '') {
            return '';
        }
        if (!self::isLink($value)) {
            $errors[] = "$label must start with https://, http:// or /.";

            return '';
        }

        return $value;
    }

    private static function imageUrl(mixed $value, string $label, array &$errors): string
    {
        $value = trim((string) $value);
        if ($value === '') {
            return '';
        }

        // The value ends up inside CSS url('...') and an <img src>, so keep it to plain URL characters.
        if (preg_match('/[\s"\'<>()\\\\]/', $value)) {
            $errors[] = "$label link contains characters that are not allowed (spaces, quotes, brackets).";

            return '';
        }

        $isLocalPath = str_starts_with($value, '/') && !str_starts_with($value, '//');
        if (!$isLocalPath && !self::isHttpUrl($value)) {
            $errors[] = "$label must be a full image link starting with https:// or a path starting with /.";

            return '';
        }

        return $value;
    }

    private static function isHttpUrl(string $value): bool
    {
        return (bool) preg_match('#^https?://#i', $value) && filter_var($value, FILTER_VALIDATE_URL) !== false;
    }

    private static function isLink(string $value): bool
    {
        $isLocalPath = str_starts_with($value, '/') && !str_starts_with($value, '//');

        return $isLocalPath || self::isHttpUrl($value);
    }
}
