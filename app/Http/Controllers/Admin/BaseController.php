<?php

namespace Pterodactyl\Http\Controllers\Admin;

use Illuminate\View\View;
use Pterodactyl\Models\Node;
use Pterodactyl\Models\User;
use Pterodactyl\Models\Server;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Services\Helpers\SoftwareVersionService;

class BaseController extends Controller
{
    /**
     * BaseController constructor.
     */
    public function __construct(private SoftwareVersionService $version)
    {
    }

    /**
     * Return the admin index view.
     */
    public function index(): View
    {
        return view('admin.index', [
            'version' => $this->version,
            'stats' => [
                'users' => User::count(),
                'new_users' => User::where('created_at', '>=', now()->subDays(7))->count(),
                'servers' => Server::count(),
                'suspended' => Server::where('status', Server::STATUS_SUSPENDED)->count(),
                'nodes' => Node::count(),
            ],
        ]);
    }
}
