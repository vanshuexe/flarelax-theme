<?php

namespace Pterodactyl\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Pterodactyl\Services\Helpers\ThemeAppearance;

class ThemeMaintenance
{
    public function __construct(private ThemeAppearance $appearance)
    {
    }

    public function handle(Request $request, Closure $next)
    {
        // Login and locale endpoints stay open so admins can sign in and unlock the panel.
        if ($request->is('auth', 'auth/*', 'locales/*')) {
            return $next($request);
        }

        $appearance = $this->appearance->get();
        if (!ThemeAppearance::maintenanceActive($appearance)) {
            return $next($request);
        }

        $user = Auth::user();
        if ($user && $user->root_admin) {
            return $next($request);
        }

        $maintenance = $appearance['maintenance'];

        return response()->view('maintenance', [
            'title' => $maintenance['title'],
            'message' => $maintenance['message'],
            'endsAt' => $maintenance['ends_at'],
            'appName' => config('app.name'),
            'palette' => ThemeAppearance::palette((string) ($appearance['accent'] ?? '')),
        ], 503);
    }
}
