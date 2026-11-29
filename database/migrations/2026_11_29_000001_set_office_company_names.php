<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Company names for both offices (Canada first), and the Canada city.
     * Only fills blanks, so anything already typed in Admin → Settings stays.
     */
    public function up(): void
    {
        foreach ([
            'office_canada_company' => 'DNE Technology Consultants INC.',
            'office_canada_address' => 'Vancouver, BC, Canada',
            'office_india_company' => 'DNECO Labs Private Limited',
        ] as $key => $value) {
            if (trim((string) Setting::where('key', $key)->value('value')) === '') {
                Setting::set($key, $value, 'contact');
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
