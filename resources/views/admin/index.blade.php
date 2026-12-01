@extends('layouts.admin')

@section('title')
    Administration
@endsection

@section('content-header')
    <h1>Administrative Overview<small>A quick glance at your system.</small></h1>
    <ol class="breadcrumb">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Index</li>
    </ol>
@endsection

@section('content')
<div class="row">
    <div class="col-xs-6 col-sm-3">
        <div class="small-box bg-aqua">
            <div class="inner">
                <h3>{{ number_format($stats['users']) }}</h3>
                <p>Total Users</p>
            </div>
            <div class="icon"><i class="fa fa-users"></i></div>
            <span class="small-box-footer">{{ number_format($stats['new_users']) }} new in the last 7 days</span>
        </div>
    </div>
    <div class="col-xs-6 col-sm-3">
        <div class="small-box bg-green">
            <div class="inner">
                <h3>{{ number_format($stats['servers']) }}</h3>
                <p>Total Servers</p>
            </div>
            <div class="icon"><i class="fa fa-server"></i></div>
            <a href="{{ route('admin.servers') }}" class="small-box-footer">Manage servers <i class="fa fa-arrow-circle-right"></i></a>
        </div>
    </div>
    <div class="col-xs-6 col-sm-3">
        <div class="small-box bg-red">
            <div class="inner">
                <h3>{{ number_format($stats['suspended']) }}</h3>
                <p>Suspended Servers</p>
            </div>
            <div class="icon"><i class="fa fa-ban"></i></div>
            <a href="{{ route('admin.servers') }}" class="small-box-footer">Review <i class="fa fa-arrow-circle-right"></i></a>
        </div>
    </div>
    <div class="col-xs-6 col-sm-3">
        <div class="small-box bg-purple">
            <div class="inner">
                <h3>{{ number_format($stats['nodes']) }}</h3>
                <p>Nodes</p>
            </div>
            <div class="icon"><i class="fa fa-sitemap"></i></div>
            <a href="{{ route('admin.nodes') }}" class="small-box-footer">Manage nodes <i class="fa fa-arrow-circle-right"></i></a>
        </div>
    </div>
</div>
<div class="row">
    <div class="col-xs-12">
        <div class="box
            @if($version->isLatestPanel())
                box-success
            @else
                box-danger
            @endif
        ">
            <div class="box-header with-border">
                <h3 class="box-title">System Information</h3>
            </div>
            <div class="box-body">
                @if ($version->isLatestPanel())
                    You are running Pterodactyl Panel version <code>{{ config('app.version') }}</code>. Your panel is up-to-date!
                @else
                    Your panel is <strong>not up-to-date!</strong> The latest version is <a href="https://github.com/Pterodactyl/Panel/releases/v{{ $version->getPanel() }}" target="_blank"><code>{{ $version->getPanel() }}</code></a> and you are currently running version <code>{{ config('app.version') }}</code>. You can find instructions on how to update your panel <a href="https://pterodactyl.io/panel/1.0/updating.html">here</a>.
                @endif
            </div>
        </div>
    </div>
</div>
<div class="row">
    <div class="col-xs-6 col-sm-3 text-center">
        <a href="{{ $version->getDiscord() }}"><button class="btn btn-warning" style="width:100%;"><i class="fa fa-fw fa-support"></i> Get Help <small>(via Discord)</small></button></a>
    </div>
    <div class="col-xs-6 col-sm-3 text-center">
        <a href="https://pterodactyl.io"><button class="btn btn-primary" style="width:100%;"><i class="fa fa-fw fa-link"></i> Documentation</button></a>
    </div>
    <div class="clearfix visible-xs-block">&nbsp;</div>
    <div class="col-xs-6 col-sm-3 text-center">
        <a href="https://github.com/pterodactyl/panel"><button class="btn btn-primary" style="width:100%;"><i class="fa fa-fw fa-support"></i> GitHub</button></a>
    </div>
    <div class="col-xs-6 col-sm-3 text-center">
        <a href="{{ $version->getDonations() }}"><button class="btn btn-success" style="width:100%;"><i class="fa fa-fw fa-money"></i> Support the Project</button></a>
    </div>
</div>
@endsection
