<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Footer tagline: drop the old "DNE Tech Consultants -" prefix; the logo above already names us.
     */
    public function up(): void
    {
        Setting::set('footer_tagline', 'Technology that works. Results that matter.', 'general');
    }

    public function down(): void
    {
        // Settings only.
    }
};
