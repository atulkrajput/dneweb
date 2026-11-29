<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * India address shows city only: "Dehradun, Uttarakhand (INDIA) 248001".
     * Updates the saved setting (if blank or still the old street address) and re-applies the Privacy Policy.
     */
    public function up(): void
    {
        $current = trim((string) Setting::where('key', 'office_india_address')->value('value'));

        if ($current === '' || str_starts_with($current, '2nd Floor, 44A IT Park')) {
            Setting::set('office_india_address', 'Dehradun, Uttarakhand (INDIA) 248001', 'contact');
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
