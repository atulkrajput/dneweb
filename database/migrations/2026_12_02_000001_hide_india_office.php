<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Hide the India office for now (switch: Admin → Settings → Contact → Show India office).
     * Re-applies the Privacy Policy, which now lists only the Canada office.
     */
    public function up(): void
    {
        if (!Setting::where('key', 'office_india_visible')->exists()) {
            Setting::set('office_india_visible', '0', 'contact');
        }

        DB::table('legal_pages')->where('slug', 'privacy-policy')->update([
            'content' => file_get_contents(database_path('content/privacy-policy.html')),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        // Settings and content only.
    }
};
