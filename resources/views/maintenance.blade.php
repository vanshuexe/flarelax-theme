<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>{{ $title ?? 'Maintenance' }} &middot; {{ $appName ?? 'Panel' }}</title>
    <style>
        :root {
            @foreach($palette as $shade => $rgb)
                --primary-{{ $shade }}: {{ $rgb }};
            @endforeach
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            font-family: Inter, "IBM Plex Sans", system-ui, sans-serif;
            color: #e5e7eb;
            background:
                radial-gradient(ellipse 60% 50% at 50% -10%, rgba(var(--primary-500), 0.35), transparent 70%),
                radial-gradient(ellipse 40% 40% at 100% 100%, rgba(var(--primary-500), 0.15), transparent 70%),
                #070a12;
        }
        .card {
            width: 100%;
            max-width: 560px;
            text-align: center;
            padding: 48px 40px;
            border: 1px solid rgba(148, 163, 184, 0.15);
            border-radius: 20px;
            background: rgba(17, 24, 39, 0.78);
            backdrop-filter: blur(14px);
            box-shadow: 0 30px 80px -30px rgba(var(--primary-500), 0.6);
        }
        .icon {
            width: 64px;
            height: 64px;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 18px;
            background: linear-gradient(135deg, rgb(var(--primary-500)), rgb(var(--primary-700)));
            box-shadow: 0 10px 34px -10px rgba(var(--primary-500), 0.65);
        }
        .icon svg { width: 30px; height: 30px; color: #fff; }
        h1 { margin: 0 0 10px; font-size: 24px; letter-spacing: -0.01em; }
        p { margin: 0; color: #9ca3af; line-height: 1.6; }
        .countdown { margin-top: 22px; font-size: 14px; color: #d1d5db; }
        .countdown strong { color: rgb(var(--primary-300)); font-variant-numeric: tabular-nums; }
        .actions { margin-top: 28px; }
        button {
            font: inherit;
            cursor: pointer;
            color: #fff;
            border: 0;
            border-radius: 10px;
            padding: 11px 22px;
            background: rgb(var(--primary-600));
            transition: filter 150ms ease, transform 150ms ease;
        }
        button:hover { filter: brightness(1.1); transform: translateY(-1px); }
        .brand { margin-top: 26px; font-size: 12px; letter-spacing: 0.18em; text-transform: uppercase; color: #4b5563; }
    </style>
</head>
<body>
    <div class="card">
        <div class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.7-2.7 2.3-2.3Z"/>
            </svg>
        </div>
        <h1>{{ $title ?? 'Scheduled maintenance' }}</h1>
        <p>{{ $message ?? 'We are making some improvements and will be back shortly.' }}</p>
        @if(!empty($endsAt))
            <p class="countdown">Expected back in <strong id="countdown">soon</strong></p>
        @endif
        <div class="actions">
            <button type="button" onclick="window.location.reload()">Check again</button>
        </div>
        <div class="brand">{{ $appName ?? 'Panel' }}</div>
    </div>
    @if(!empty($endsAt))
        <script>
            (function () {
                var target = new Date(@json($endsAt)).getTime();
                var el = document.getElementById('countdown');
                if (!el || isNaN(target)) return;

                function tick() {
                    var diff = target - Date.now();
                    if (diff <= 0) {
                        el.textContent = 'a moment';
                        window.location.reload();
                        return;
                    }
                    var mins = Math.floor(diff / 60000);
                    var hours = Math.floor(mins / 60);
                    var days = Math.floor(hours / 24);
                    var text;
                    if (days > 0) text = days + 'd ' + (hours % 24) + 'h';
                    else if (hours > 0) text = hours + 'h ' + (mins % 60) + 'm';
                    else text = (mins % 60) + 'm ' + Math.floor((diff % 60000) / 1000) + 's';
                    el.textContent = text;
                    setTimeout(tick, 1000);
                }
                tick();
            })();
        </script>
    @endif
</body>
</html>
