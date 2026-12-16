<?php

namespace App\Providers;

use App\Models\Incident;
use App\Models\SecurityEvent;
use App\Observers\IncidentObserver;
use App\Observers\SecurityEventObserver;
use App\Services\AuthService;
use App\Contracts\AuthServiceInterface;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(AuthServiceInterface::class, AuthService::class);
    }

    public function boot(): void
    {
        Schema::defaultStringLength(191);

        SecurityEvent::observe(SecurityEventObserver::class);
        Incident::observe(IncidentObserver::class);

        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)->by($request->input('email') . '|' . $request->ip());
        });

        RateLimiter::for('register', function (Request $request) {
            return Limit::perMinute(10)->by($request->input('email') . '|' . $request->ip());
        });

        // for multiple auth-action common-logic
        RateLimiter::for('auth-actions', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });
    }
}
