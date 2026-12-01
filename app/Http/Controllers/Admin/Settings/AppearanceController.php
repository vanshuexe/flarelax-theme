<?php

namespace Pterodactyl\Http\Controllers\Admin\Settings;

use Illuminate\View\View;
use Illuminate\Support\Str;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Services\Helpers\ThemeAppearance;

class AppearanceController extends Controller
{
    // Uploaded images are stored here, inside the public web root.
    private const UPLOAD_DIR = 'themes/pterodactyl/uploads';

    public function __construct(private AlertsMessageBag $alert, private ThemeAppearance $appearance)
    {
    }

    /**
     * Render the Appearance settings tab.
     */
    public function index(): View
    {
        return view('admin.settings.appearance', [
            'appearance' => $this->appearance->get(),
            'categories' => ThemeAppearance::CATEGORIES,
            'icons' => ThemeAppearance::ICONS,
            'noticeTypes' => ThemeAppearance::NOTICE_TYPES,
            'socialNetworks' => ThemeAppearance::SOCIALS,
            'accents' => ThemeAppearance::ACCENTS,
            'maxLinks' => ThemeAppearance::MAX_LINKS,
            'maxFooterLinks' => ThemeAppearance::MAX_FOOTER_LINKS,
            'maxSocials' => ThemeAppearance::MAX_SOCIALS,
        ]);
    }

    /**
     * Save the branding, notices and dashboard widgets.
     *
     * @throws \Pterodactyl\Exceptions\Model\DataValidationException
     */
    public function update(Request $request): RedirectResponse
    {
        $image = ['nullable', 'file', 'mimes:png,jpg,jpeg,webp,gif', 'max:4096'];
        $url = ['nullable', 'string', 'max:2048'];

        $data = $request->validate([
            'logo' => ['nullable', 'string', 'max:2048'],
            'logo_file' => $image,
            'accent' => ['nullable', 'string', 'in:' . implode(',', array_keys(ThemeAppearance::ACCENTS))],

            'notice' => ['nullable', 'array'],
            'notice.enabled' => ['nullable', 'boolean'],
            'notice.type' => ['nullable', 'string', 'in:' . implode(',', array_keys(ThemeAppearance::NOTICE_TYPES))],
            'notice.message' => ['nullable', 'string', 'max:240'],
            'notice.link_text' => ['nullable', 'string', 'max:40'],
            'notice.link_url' => $url,
            'notice.starts_at' => ['nullable', 'string', 'max:40'],
            'notice.ends_at' => ['nullable', 'string', 'max:40'],
            'notice.sticky' => ['nullable', 'boolean'],
            'notice.audience' => ['nullable', 'string', 'in:all,admins'],

            'hero' => ['nullable', 'array'],
            'hero.enabled' => ['nullable', 'boolean'],
            'hero.title' => ['nullable', 'string', 'max:80'],
            'hero.subtitle' => ['nullable', 'string', 'max:160'],
            'hero.image' => $url,
            'hero.button_text' => ['nullable', 'string', 'max:40'],
            'hero.button_url' => $url,

            'maintenance' => ['nullable', 'array'],
            'maintenance.enabled' => ['nullable', 'boolean'],
            'maintenance.lock' => ['nullable', 'boolean'],
            'maintenance.title' => ['nullable', 'string', 'max:80'],
            'maintenance.message' => ['nullable', 'string', 'max:240'],
            'maintenance.starts_at' => ['nullable', 'string', 'max:40'],
            'maintenance.ends_at' => ['nullable', 'string', 'max:40'],

            'footer' => ['nullable', 'array'],
            'footer.enabled' => ['nullable', 'boolean'],
            'footer.text' => ['nullable', 'string', 'max:240'],
            'footer.links' => ['nullable', 'array', 'max:' . ThemeAppearance::MAX_FOOTER_LINKS],
            'footer.links.*.label' => ['nullable', 'string', 'max:30'],
            'footer.links.*.url' => $url,

            'socials' => ['nullable', 'array', 'max:' . ThemeAppearance::MAX_SOCIALS],
            'socials.*.platform' => ['nullable', 'string', 'max:30'],
            'socials.*.url' => $url,

            'support' => ['nullable', 'array'],
            'support.enabled' => ['nullable', 'boolean'],
            'support.label' => ['nullable', 'string', 'max:40'],
            'support.url' => $url,

            'status' => ['nullable', 'array'],
            'status.enabled' => ['nullable', 'boolean'],
            'status.text' => ['nullable', 'string', 'max:40'],
            'status.url' => $url,

            'changelog' => ['nullable', 'array'],
            'changelog.enabled' => ['nullable', 'boolean'],
            'changelog.version' => ['nullable', 'string', 'max:40'],
            'changelog.title' => ['nullable', 'string', 'max:80'],
            'changelog.body' => ['nullable', 'string', 'max:4000'],

            'login' => ['nullable', 'array'],
            'login.heading' => ['nullable', 'string', 'max:80'],
            'login.subtitle' => ['nullable', 'string', 'max:160'],
            'login.background' => $url,

            'features' => ['nullable', 'array'],
            'features.plugins' => ['nullable', 'boolean'],
            'features.versions' => ['nullable', 'boolean'],
            'features.quick_links' => ['nullable', 'boolean'],
            'features.status_filter' => ['nullable', 'boolean'],
            'features.node_filter' => ['nullable', 'boolean'],
            'features.server_resources' => ['nullable', 'boolean'],
            'features.server_sort' => ['nullable', 'string', 'in:default,name,node'],

            'banners' => ['nullable', 'array'],
            'banners.*' => ['nullable', 'string', 'max:2048'],
            'banner_files' => ['nullable', 'array'],
            'banner_files.*' => $image,

            'links' => ['nullable', 'array', 'max:' . ThemeAppearance::MAX_LINKS],
            'links.*.title' => ['nullable', 'string', 'max:40'],
            'links.*.subtitle' => ['nullable', 'string', 'max:60'],
            'links.*.url' => $url,
            'links.*.icon' => ['nullable', 'string'],

            'custom' => ['nullable', 'array'],
            'custom.css' => ['nullable', 'string', 'max:20000'],
            'custom.head' => ['nullable', 'string', 'max:20000'],
        ], [
            'logo_file.mimes' => 'The logo must be a PNG, JPG, WEBP or GIF image.',
            'banner_files.*.mimes' => 'Banners must be PNG, JPG, WEBP or GIF images.',
            'logo_file.max' => 'The logo must be 4 MB or smaller.',
            'banner_files.*.max' => 'Banners must be 4 MB or smaller.',
        ]);

        $logo = (string) ($data['logo'] ?? '');
        if ($request->hasFile('logo_file')) {
            $logo = $this->storeUpload($request->file('logo_file'), 'logo');
        }

        $banners = [];
        foreach (array_keys(ThemeAppearance::CATEGORIES) as $category) {
            $banners[$category] = (string) ($data['banners'][$category] ?? '');
            if ($request->hasFile("banner_files.$category")) {
                $banners[$category] = $this->storeUpload($request->file("banner_files.$category"), "banner-$category");
            }
        }

        $bool = fn (string $key) => $request->boolean($key);
        $str = fn (string $group, string $key, string $default = '') => (string) ($data[$group][$key] ?? $default);

        $errors = $this->appearance->save([
            'logo' => $logo,
            'accent' => (string) ($data['accent'] ?? ''),
            'notice' => [
                'enabled' => $bool('notice.enabled'),
                'type' => $str('notice', 'type', 'announcement'),
                'message' => $str('notice', 'message'),
                'link_text' => $str('notice', 'link_text'),
                'link_url' => $str('notice', 'link_url'),
                'starts_at' => $str('notice', 'starts_at'),
                'ends_at' => $str('notice', 'ends_at'),
                'sticky' => $bool('notice.sticky'),
                'audience' => $str('notice', 'audience', 'all'),
            ],
            'hero' => [
                'enabled' => $bool('hero.enabled'),
                'title' => $str('hero', 'title'),
                'subtitle' => $str('hero', 'subtitle'),
                'image' => $str('hero', 'image'),
                'button_text' => $str('hero', 'button_text'),
                'button_url' => $str('hero', 'button_url'),
            ],
            'maintenance' => [
                'enabled' => $bool('maintenance.enabled'),
                'lock' => $bool('maintenance.lock'),
                'title' => $str('maintenance', 'title'),
                'message' => $str('maintenance', 'message'),
                'starts_at' => $str('maintenance', 'starts_at'),
                'ends_at' => $str('maintenance', 'ends_at'),
            ],
            'footer' => [
                'enabled' => $bool('footer.enabled'),
                'text' => $str('footer', 'text'),
                'links' => $data['footer']['links'] ?? [],
            ],
            'socials' => $data['socials'] ?? [],
            'support' => [
                'enabled' => $bool('support.enabled'),
                'label' => $str('support', 'label'),
                'url' => $str('support', 'url'),
            ],
            'status' => [
                'enabled' => $bool('status.enabled'),
                'text' => $str('status', 'text'),
                'url' => $str('status', 'url'),
            ],
            'changelog' => [
                'enabled' => $bool('changelog.enabled'),
                'version' => $str('changelog', 'version'),
                'title' => $str('changelog', 'title'),
                'body' => $str('changelog', 'body'),
            ],
            'login' => [
                'heading' => $str('login', 'heading'),
                'subtitle' => $str('login', 'subtitle'),
                'background' => $str('login', 'background'),
            ],
            'features' => [
                'plugins' => $bool('features.plugins'),
                'versions' => $bool('features.versions'),
                'quick_links' => $bool('features.quick_links'),
                'status_filter' => $bool('features.status_filter'),
                'node_filter' => $bool('features.node_filter'),
                'server_resources' => $bool('features.server_resources'),
                'server_sort' => $str('features', 'server_sort', 'default'),
            ],
            'banners' => $banners,
            'links' => $data['links'] ?? [],
            'custom' => [
                'css' => (string) ($data['custom']['css'] ?? ''),
                'head' => (string) ($data['custom']['head'] ?? ''),
            ],
        ]);

        if (!empty($errors)) {
            $this->alert->danger(implode('<br>', array_map('e', $errors)))->flash();

            return redirect()->route('admin.settings.appearance')->withInput();
        }

        $this->alert->success('Appearance saved. Users see the changes the next time they load a page.')->flash();

        return redirect()->route('admin.settings.appearance');
    }

    /**
     * Move an uploaded image into the public uploads folder and return its URL path.
     */
    private function storeUpload(UploadedFile $file, string $prefix): string
    {
        $directory = public_path(self::UPLOAD_DIR);
        if (!is_dir($directory)) {
            mkdir($directory, 0755, true);
        }

        // The extension comes from the detected file type, never from the client's filename.
        $extension = $file->guessExtension() ?: 'png';
        $name = sprintf('%s-%s.%s', $prefix, Str::lower(Str::random(12)), $extension);
        $file->move($directory, $name);

        return '/' . self::UPLOAD_DIR . '/' . $name;
    }
}
