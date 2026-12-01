@extends('layouts.admin')
@include('partials/admin.settings.nav', ['activeTab' => 'appearance'])

@section('title')
    Appearance
@endsection

@section('content-header')
    <h1>Appearance<small>Branding, notices, dashboard widgets and access.</small></h1>
    <ol class="breadcrumb">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li><a href="{{ route('admin.settings') }}">Settings</a></li>
        <li class="active">Appearance</li>
    </ol>
@endsection

@section('content')
    @yield('settings::nav')
    @php
        $logo = old('logo', $appearance['logo']);
        $accent = old('accent', $appearance['accent']);

        $oldNotice = old('notice');
        $notice = is_array($oldNotice) ? array_merge($appearance['notice'], $oldNotice) : $appearance['notice'];

        $oldHero = old('hero');
        $hero = is_array($oldHero) ? array_merge($appearance['hero'], $oldHero) : $appearance['hero'];

        $oldMaintenance = old('maintenance');
        $maintenance = is_array($oldMaintenance) ? array_merge($appearance['maintenance'], $oldMaintenance) : $appearance['maintenance'];

        $oldFooter = old('footer');
        $footer = is_array($oldFooter) ? array_merge($appearance['footer'], $oldFooter) : $appearance['footer'];
        $footerLinks = is_array(old('footer.links')) ? array_values(old('footer.links')) : $appearance['footer']['links'];

        $socials = is_array(old('socials')) ? array_values(old('socials')) : $appearance['socials'];

        $oldSupport = old('support');
        $support = is_array($oldSupport) ? array_merge($appearance['support'], $oldSupport) : $appearance['support'];

        $oldStatus = old('status');
        $status = is_array($oldStatus) ? array_merge($appearance['status'], $oldStatus) : $appearance['status'];

        $oldChangelog = old('changelog');
        $changelog = is_array($oldChangelog) ? array_merge($appearance['changelog'], $oldChangelog) : $appearance['changelog'];

        $oldLogin = old('login');
        $login = is_array($oldLogin) ? array_merge($appearance['login'], $oldLogin) : $appearance['login'];

        $oldFeatures = old('features');
        $features = is_array($oldFeatures) ? array_merge($appearance['features'], $oldFeatures) : $appearance['features'];

        $oldLinks = old('links');
        $links = is_array($oldLinks) ? array_values($oldLinks) : $appearance['links'];

        $oldCustom = old('custom');
        $custom = is_array($oldCustom) ? array_merge($appearance['custom'], $oldCustom) : $appearance['custom'];
    @endphp
    <form action="{{ route('admin.settings.appearance') }}" method="POST" enctype="multipart/form-data">
        {!! csrf_field() !!}

        <div class="row">
            <div class="col-xs-12">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Branding</h3>
                    </div>
                    <div class="box-body">
                        <div class="row">
                            <div class="col-sm-2 text-center">
                                <div class="appearance-preview appearance-preview--logo">
                                    @if($logo)
                                        <img src="{{ $logo }}" alt="Current logo">
                                    @else
                                        <span class="text-muted"><small>Default icon</small></span>
                                    @endif
                                </div>
                            </div>
                            <div class="form-group col-sm-5">
                                <label class="control-label" for="logo">Image link</label>
                                <input type="text" class="form-control" id="logo" name="logo" value="{{ $logo }}" placeholder="https://example.com/logo.png" />
                                <p class="text-muted"><small>Shown in the sidebar next to your company name and on the login page. Leave empty to use the default icon. A square image works best.</small></p>
                            </div>
                            <div class="form-group col-sm-5">
                                <label class="control-label" for="logo_file">Or upload an image</label>
                                <input type="file" class="form-control" id="logo_file" name="logo_file" accept="image/png,image/jpeg,image/webp,image/gif" />
                                <p class="text-muted"><small>PNG, JPG, WEBP or GIF, up to 4 MB. An upload replaces the link.</small></p>
                            </div>
                        </div>
                        <div class="row">
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="accent">Accent colour</label>
                                <select id="accent" name="accent" class="form-control">
                                    @foreach($accents as $accentKey => $accentData)
                                        <option value="{{ $accentKey }}" @if((string) $accent === (string) $accentKey) selected @endif>
                                            {{ $accentData['label'] }} ({{ $accentData['color'] }})
                                        </option>
                                    @endforeach
                                </select>
                                <p class="text-muted"><small>Re-themes buttons, links, highlights and the glow across the panel.</small></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-xs-12">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Site notice</h3>
                    </div>
                    <div class="box-body">
                        <p class="text-muted">A bar at the top of every page, including the login page. Use it for announcements, warnings, outages or scheduled maintenance. It can be scheduled, made sticky and limited to admins.</p>
                        <div class="row">
                            <div class="form-group col-sm-3">
                                <label class="control-label">Visibility</label>
                                <div class="checkbox">
                                    <label><input type="checkbox" name="notice[enabled]" value="1" @if($notice['enabled']) checked @endif> Show site notice</label>
                                </div>
                                <div class="checkbox">
                                    <label><input type="checkbox" name="notice[sticky]" value="1" @if($notice['sticky']) checked @endif> Sticky (cannot be dismissed)</label>
                                </div>
                            </div>
                            <div class="form-group col-sm-3">
                                <label class="control-label" for="notice-type">Type</label>
                                <select id="notice-type" name="notice[type]" class="form-control">
                                    @foreach($noticeTypes as $typeKey => $typeLabel)
                                        <option value="{{ $typeKey }}" @if($notice['type'] === $typeKey) selected @endif>{{ $typeLabel }}</option>
                                    @endforeach
                                </select>
                                <label class="control-label" for="notice-audience" style="margin-top:10px;">Audience</label>
                                <select id="notice-audience" name="notice[audience]" class="form-control">
                                    <option value="all" @if($notice['audience'] === 'all') selected @endif>Everyone</option>
                                    <option value="admins" @if($notice['audience'] === 'admins') selected @endif>Admins only</option>
                                </select>
                            </div>
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="notice-message">Message</label>
                                <input type="text" class="form-control" id="notice-message" name="notice[message]" value="{{ $notice['message'] }}" maxlength="240" placeholder="Scheduled maintenance tonight at 22:00 UTC." />
                                <p class="text-muted"><small>Keep it short, up to 240 characters.</small></p>
                            </div>
                        </div>
                        <div class="row">
                            <div class="form-group col-sm-4">
                                <label class="control-label" for="notice-link-text">Link text (optional)</label>
                                <input type="text" class="form-control" id="notice-link-text" name="notice[link_text]" value="{{ $notice['link_text'] }}" maxlength="40" placeholder="Learn more" />
                            </div>
                            <div class="form-group col-sm-8">
                                <label class="control-label" for="notice-link-url">Link URL (optional)</label>
                                <input type="text" class="form-control" id="notice-link-url" name="notice[link_url]" value="{{ $notice['link_url'] }}" placeholder="https://status.example.com or /account" />
                            </div>
                        </div>
                        <div class="row">
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="notice-starts">Show from (optional)</label>
                                <input type="datetime-local" class="form-control" id="notice-starts" name="notice[starts_at]" value="{{ $notice['starts_at'] }}" />
                            </div>
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="notice-ends">Show until (optional)</label>
                                <input type="datetime-local" class="form-control" id="notice-ends" name="notice[ends_at]" value="{{ $notice['ends_at'] }}" />
                                <p class="text-muted"><small>Uses the visitor's local time. Leave both empty to always show it.</small></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-xs-12">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Dashboard hero banner</h3>
                    </div>
                    <div class="box-body">
                        <p class="text-muted">A large card at the top of the server list with a title, text and an optional button.</p>
                        <div class="checkbox">
                            <label><input type="checkbox" name="hero[enabled]" value="1" @if($hero['enabled']) checked @endif> Show hero banner</label>
                        </div>
                        <div class="row">
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="hero-title">Title</label>
                                <input type="text" class="form-control" id="hero-title" name="hero[title]" value="{{ $hero['title'] }}" maxlength="80" placeholder="Welcome to FlareLax" />
                            </div>
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="hero-image">Background image link (optional)</label>
                                <input type="text" class="form-control" id="hero-image" name="hero[image]" value="{{ $hero['image'] }}" placeholder="https://example.com/hero.jpg" />
                            </div>
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="hero-subtitle">Text</label>
                            <input type="text" class="form-control" id="hero-subtitle" name="hero[subtitle]" value="{{ $hero['subtitle'] }}" maxlength="160" placeholder="Fast, reliable game hosting built for your community." />
                        </div>
                        <div class="row">
                            <div class="form-group col-sm-4">
                                <label class="control-label" for="hero-button-text">Button text (optional)</label>
                                <input type="text" class="form-control" id="hero-button-text" name="hero[button_text]" value="{{ $hero['button_text'] }}" maxlength="40" placeholder="Join Discord" />
                            </div>
                            <div class="form-group col-sm-8">
                                <label class="control-label" for="hero-button-url">Button link (optional)</label>
                                <input type="text" class="form-control" id="hero-button-url" name="hero[button_url]" value="{{ $hero['button_url'] }}" placeholder="https://discord.gg/... or /account" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-xs-12">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Maintenance window</h3>
                    </div>
                    <div class="box-body">
                        <p class="text-muted">Shows a countdown on the dashboard. Enable the lock to close the panel to non-admins during the window (API and servers keep running, so Wings is not affected).</p>
                        <div class="checkbox">
                            <label><input type="checkbox" name="maintenance[enabled]" value="1" @if($maintenance['enabled']) checked @endif> Show maintenance countdown</label>
                        </div>
                        <div class="checkbox">
                            <label><input type="checkbox" name="maintenance[lock]" value="1" @if($maintenance['lock']) checked @endif> Lock the panel to non-admins during the window</label>
                        </div>
                        <div class="row">
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="maintenance-title">Title</label>
                                <input type="text" class="form-control" id="maintenance-title" name="maintenance[title]" value="{{ $maintenance['title'] }}" maxlength="80" />
                            </div>
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="maintenance-message">Message</label>
                                <input type="text" class="form-control" id="maintenance-message" name="maintenance[message]" value="{{ $maintenance['message'] }}" maxlength="240" />
                            </div>
                        </div>
                        <div class="row">
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="maintenance-starts">Starts (optional for lock)</label>
                                <input type="datetime-local" class="form-control" id="maintenance-starts" name="maintenance[starts_at]" value="{{ $maintenance['starts_at'] }}" />
                            </div>
                            <div class="form-group col-sm-6">
                                <label class="control-label" for="maintenance-ends">Ends</label>
                                <input type="datetime-local" class="form-control" id="maintenance-ends" name="maintenance[ends_at]" value="{{ $maintenance['ends_at'] }}" />
                                <p class="text-muted"><small>With no start/end, the lock applies immediately until you turn it off.</small></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-xs-12">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Footer &amp; social links</h3>
                    </div>
                    <div class="box-body">
                        <div class="checkbox">
                            <label><input type="checkbox" name="footer[enabled]" value="1" @if($footer['enabled']) checked @endif> Show custom footer</label>
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="footer-text">Footer text</label>
                            <input type="text" class="form-control" id="footer-text" name="footer[text]" value="{{ $footer['text'] }}" maxlength="240" placeholder="FlareLax Technologies — game hosting done right." />
                        </div>
                        @for($i = 0; $i < $maxFooterLinks; $i++)
                            @php $fl = $footerLinks[$i] ?? []; @endphp
                            <div class="row">
                                <div class="form-group col-sm-5">
                                    <label class="control-label">Footer link {{ $i + 1 }} label</label>
                                    <input type="text" class="form-control" name="footer[links][{{ $i }}][label]" value="{{ $fl['label'] ?? '' }}" maxlength="30" placeholder="Terms" />
                                </div>
                                <div class="form-group col-sm-7">
                                    <label class="control-label">Footer link {{ $i + 1 }} URL</label>
                                    <input type="text" class="form-control" name="footer[links][{{ $i }}][url]" value="{{ $fl['url'] ?? '' }}" placeholder="https:// or /path" />
                                </div>
                            </div>
                        @endfor
                        <hr />
                        <p class="text-muted">Social icons appear in the footer and on the login page. Leave a URL empty to hide it.</p>
                        @for($i = 0; $i < $maxSocials; $i++)
                            @php $sc = $socials[$i] ?? []; @endphp
                            <div class="row">
                                <div class="form-group col-sm-4">
                                    <label class="control-label">Social {{ $i + 1 }} network</label>
                                    <select class="form-control" name="socials[{{ $i }}][platform]">
                                        <option value="">—</option>
                                        @foreach($socialNetworks as $socialKey => $socialLabel)
                                            <option value="{{ $socialKey }}" @if(($sc['platform'] ?? '') === $socialKey) selected @endif>{{ $socialLabel }}</option>
                                        @endforeach
                                    </select>
                                </div>
                                <div class="form-group col-sm-8">
                                    <label class="control-label">Social {{ $i + 1 }} URL</label>
                                    <input type="text" class="form-control" name="socials[{{ $i }}][url]" value="{{ $sc['url'] ?? '' }}" placeholder="https://discord.gg/..." />
                                </div>
                            </div>
                        @endfor
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-sm-6">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Support button</h3>
                    </div>
                    <div class="box-body">
                        <div class="checkbox">
                            <label><input type="checkbox" name="support[enabled]" value="1" @if($support['enabled']) checked @endif> Show a floating support button</label>
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="support-label">Label</label>
                            <input type="text" class="form-control" id="support-label" name="support[label]" value="{{ $support['label'] }}" maxlength="40" placeholder="Need help?" />
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="support-url">Link</label>
                            <input type="text" class="form-control" id="support-url" name="support[url]" value="{{ $support['url'] }}" placeholder="https://discord.gg/..." />
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-sm-6">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Status page button</h3>
                    </div>
                    <div class="box-body">
                        <div class="checkbox">
                            <label><input type="checkbox" name="status[enabled]" value="1" @if($status['enabled']) checked @endif> Show a status button in the top bar</label>
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="status-text">Label</label>
                            <input type="text" class="form-control" id="status-text" name="status[text]" value="{{ $status['text'] }}" maxlength="40" placeholder="Status" />
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="status-url">Link</label>
                            <input type="text" class="form-control" id="status-url" name="status[url]" value="{{ $status['url'] }}" placeholder="https://status.example.com" />
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-xs-12">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Login page</h3>
                    </div>
                    <div class="box-body">
                        <div class="row">
                            <div class="form-group col-sm-4">
                                <label class="control-label" for="login-heading">Heading (optional)</label>
                                <input type="text" class="form-control" id="login-heading" name="login[heading]" value="{{ $login['heading'] }}" maxlength="80" placeholder="Welcome back" />
                            </div>
                            <div class="form-group col-sm-4">
                                <label class="control-label" for="login-subtitle">Subtitle (optional)</label>
                                <input type="text" class="form-control" id="login-subtitle" name="login[subtitle]" value="{{ $login['subtitle'] }}" maxlength="160" placeholder="Sign in to your account to continue." />
                            </div>
                            <div class="form-group col-sm-4">
                                <label class="control-label" for="login-background">Background image link (optional)</label>
                                <input type="text" class="form-control" id="login-background" name="login[background]" value="{{ $login['background'] }}" placeholder="https://example.com/background.jpg" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-sm-6">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Feature switches</h3>
                    </div>
                    <div class="box-body">
                        <div class="checkbox"><label><input type="checkbox" name="features[plugins]" value="1" @if($features['plugins']) checked @endif> Minecraft plugin installer</label></div>
                        <div class="checkbox"><label><input type="checkbox" name="features[versions]" value="1" @if($features['versions']) checked @endif> Minecraft version changer</label></div>
                        <div class="checkbox"><label><input type="checkbox" name="features[quick_links]" value="1" @if($features['quick_links']) checked @endif> Dashboard quick links</label></div>
                        <div class="checkbox"><label><input type="checkbox" name="features[status_filter]" value="1" @if($features['status_filter']) checked @endif> Server status filter</label></div>
                        <div class="checkbox"><label><input type="checkbox" name="features[node_filter]" value="1" @if($features['node_filter']) checked @endif> Node filter for admins</label></div>
                        <div class="checkbox"><label><input type="checkbox" name="features[server_resources]" value="1" @if($features['server_resources']) checked @endif> Live CPU / RAM / disk on server cards</label></div>
                        <div class="form-group" style="margin-top:10px;">
                            <label class="control-label" for="server-sort">Server card order</label>
                            <select id="server-sort" name="features[server_sort]" class="form-control">
                                <option value="default" @if($features['server_sort'] === 'default') selected @endif>Default (panel order)</option>
                                <option value="name" @if($features['server_sort'] === 'name') selected @endif>Name (A → Z)</option>
                                <option value="node" @if($features['server_sort'] === 'node') selected @endif>Node</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-sm-6">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Changelog popup</h3>
                    </div>
                    <div class="box-body">
                        <div class="checkbox">
                            <label><input type="checkbox" name="changelog[enabled]" value="1" @if($changelog['enabled']) checked @endif> Show a "What's new" popup once per version</label>
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="changelog-version">Version key</label>
                            <input type="text" class="form-control" id="changelog-version" name="changelog[version]" value="{{ $changelog['version'] }}" maxlength="40" placeholder="2026-11" />
                            <p class="text-muted"><small>Change this to show the popup again to everyone.</small></p>
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="changelog-title">Title</label>
                            <input type="text" class="form-control" id="changelog-title" name="changelog[title]" value="{{ $changelog['title'] }}" maxlength="80" />
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="changelog-body">Notes</label>
                            <textarea class="form-control" id="changelog-body" name="changelog[body]" rows="5" maxlength="4000" placeholder="- New dashboard&#10;- Faster file manager">{{ $changelog['body'] }}</textarea>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-xs-12">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Server banners</h3>
                    </div>
                    <div class="box-body">
                        <p class="text-muted">The picture behind each server card and at the top of the server console. The theme picks the banner from the server's game. Leave a field empty to use the built-in artwork. Use images you have the rights to; a wide picture (about 2000&times;550) works best.</p>
                        @foreach($categories as $key => $label)
                            @php
                                $banner = old('banners.' . $key, $appearance['banners'][$key] ?? '');
                            @endphp
                            <div class="row appearance-row">
                                <div class="col-sm-2">
                                    <label class="control-label">{{ $label }}</label>
                                    <div class="appearance-preview appearance-preview--banner">
                                        <img src="{{ $banner ?: '/themes/pterodactyl/banners/' . $key . '.svg' }}" alt="{{ $label }} banner">
                                    </div>
                                    @unless($banner)<p class="text-muted"><small>Built-in artwork</small></p>@endunless
                                </div>
                                <div class="form-group col-sm-5">
                                    <label class="control-label" for="banner-{{ $key }}">Image link</label>
                                    <input type="text" class="form-control" id="banner-{{ $key }}" name="banners[{{ $key }}]" value="{{ $banner }}" placeholder="https://example.com/banner.jpg" />
                                </div>
                                <div class="form-group col-sm-5">
                                    <label class="control-label" for="banner-file-{{ $key }}">Or upload an image</label>
                                    <input type="file" class="form-control" id="banner-file-{{ $key }}" name="banner_files[{{ $key }}]" accept="image/png,image/jpeg,image/webp,image/gif" />
                                </div>
                            </div>
                        @endforeach
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-xs-12">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Dashboard quick links</h3>
                    </div>
                    <div class="box-body">
                        <p class="text-muted">Up to {{ $maxLinks }} cards at the top of the server list, for example your Discord, billing area or status page. Leave a row empty to hide it. If every row is empty, the cards are not shown.</p>
                        @for($i = 0; $i < $maxLinks; $i++)
                            @php
                                $link = $links[$i] ?? [];
                                $currentIcon = $link['icon'] ?? 'website';
                            @endphp
                            <div class="row appearance-row">
                                <div class="form-group col-sm-3">
                                    <label class="control-label" for="link-title-{{ $i }}">Card {{ $i + 1 }} title</label>
                                    <input type="text" class="form-control" id="link-title-{{ $i }}" name="links[{{ $i }}][title]" value="{{ $link['title'] ?? '' }}" maxlength="40" placeholder="Discord" />
                                </div>
                                <div class="form-group col-sm-3">
                                    <label class="control-label" for="link-subtitle-{{ $i }}">Short text</label>
                                    <input type="text" class="form-control" id="link-subtitle-{{ $i }}" name="links[{{ $i }}][subtitle]" value="{{ $link['subtitle'] ?? '' }}" maxlength="60" placeholder="Join our community" />
                                </div>
                                <div class="form-group col-sm-3">
                                    <label class="control-label" for="link-url-{{ $i }}">Link</label>
                                    <input type="text" class="form-control" id="link-url-{{ $i }}" name="links[{{ $i }}][url]" value="{{ $link['url'] ?? '' }}" placeholder="https://" />
                                </div>
                                <div class="form-group col-sm-3">
                                    <label class="control-label">Icon</label>
                                    <div>
                                        <div class="btn-group btn-group-sm appearance-icons" data-toggle="buttons">
                                            @foreach($icons as $iconKey => $iconLabel)
                                                <label class="btn btn-default @if($currentIcon === $iconKey) active @endif">
                                                    <input type="radio" name="links[{{ $i }}][icon]" autocomplete="off" value="{{ $iconKey }}" @if($currentIcon === $iconKey) checked @endif> {{ $iconLabel }}
                                                </label>
                                            @endforeach
                                        </div>
                                    </div>
                                </div>
                            </div>
                        @endfor
                    </div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="col-xs-12">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Custom CSS &amp; head</h3>
                    </div>
                    <div class="box-body">
                        <p class="text-muted">Advanced. Injected into the panel exactly as written, so only paste code you trust.</p>
                        <div class="form-group">
                            <label class="control-label" for="custom-css">Custom CSS</label>
                            <textarea class="form-control" id="custom-css" name="custom[css]" rows="5" maxlength="20000" placeholder=".server-card { border-radius: 20px; }">{{ $custom['css'] }}</textarea>
                        </div>
                        <div class="form-group">
                            <label class="control-label" for="custom-head">Extra &lt;head&gt; HTML</label>
                            <textarea class="form-control" id="custom-head" name="custom[head]" rows="5" maxlength="20000" placeholder="<script>...</script>">{{ $custom['head'] }}</textarea>
                        </div>
                    </div>
                    <div class="box-footer">
                        <button type="submit" class="btn btn-sm btn-primary pull-right">Save</button>
                    </div>
                </div>
            </div>
        </div>
    </form>
@endsection

@section('footer-scripts')
    @parent
    <style>
        .appearance-row + .appearance-row { border-top: 1px solid #f0f0f0; padding-top: 12px; }
        .appearance-preview { display: flex; align-items: center; justify-content: center; background: #1f2937; border-radius: 4px; overflow: hidden; margin-bottom: 6px; }
        .appearance-preview--logo { width: 72px; height: 72px; margin: 0 auto 6px; }
        .appearance-preview--logo img { max-width: 100%; max-height: 100%; object-fit: contain; }
        .appearance-preview--banner { width: 100%; height: 48px; }
        .appearance-preview--banner img { width: 100%; height: 100%; object-fit: cover; }
        .appearance-icons { display: flex; flex-wrap: wrap; }
        .appearance-icons .btn { margin-bottom: 4px; }
    </style>
@endsection
