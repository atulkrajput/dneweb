<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Footer tagline becomes a short paragraph about DNECO.
     */
    public function up(): void
    {
        Setting::set('footer_tagline', 'DNECO helps businesses build, automate and scale with AI, custom software and reliable IT. Technology that works. Results that matter.', 'general');
    }

    public function down(): void
    {
        // Settings only.
    }
};
