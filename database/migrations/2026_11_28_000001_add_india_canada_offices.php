<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Offices are now India (Registered Office) and Canada instead of Chicago.
     * Addresses and company names are editable in Admin → Settings → Contact.
     * Also re-applies the Privacy Policy text, whose contact section lists the offices.
     */
    public function up(): void
    {
        if (!Setting::where('key', 'office_india_address')->exists()) {
            Setting::set('office_india_address', '2nd Floor, 44A IT Park, Sahastradhara Road, Dehradun, Uttarakhand 248001', 'contact');
        }
        foreach (['office_india_company', 'office_canada_company', 'office_canada_address'] as $key) {
            if (!Setting::where('key', $key)->exists()) {
                Setting::set($key, '', 'contact');
            }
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
