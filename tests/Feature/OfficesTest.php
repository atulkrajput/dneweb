<?php

namespace Tests\Feature;

use App\Models\LegalPage;
use App\Models\Setting;
use App\Services\ChatAssistantService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficesTest extends TestCase
{
    use RefreshDatabase;

    public function test_contact_page_gets_the_india_office_and_editable_canada_office(): void
    {
        $this->get('/contact')->assertOk()->assertInertia(fn ($page) => $page
            ->where('settings.office_india_address', 'Dehradun, Uttarakhand (INDIA) 248001')
            ->where('settings.office_canada_address', 'Vancouver, BC, Canada')
            ->where('settings.office_canada_company', 'DNE Technology Consultants INC.')
            ->where('settings.office_india_company', 'DNECO Labs Private Limited'));

        Setting::set('office_canada_address', '100 King St W, Toronto, ON', 'contact');

        $this->get('/contact')->assertInertia(fn ($page) => $page->where('settings.office_canada_address', '100 King St W, Toronto, ON'));
    }

    public function test_india_office_is_hidden_until_switched_on(): void
    {
        $this->get('/contact')->assertInertia(fn ($page) => $page->where('settings.office_india_visible', '0'));
        $this->assertStringNotContainsString('India', ChatAssistantService::officesText());
        $this->assertStringNotContainsString('Dehradun', LegalPage::where('slug', 'privacy-policy')->value('content') ?? '');

        Setting::set('office_india_visible', '1', 'contact');

        $this->get('/contact')->assertInertia(fn ($page) => $page->where('settings.office_india_visible', '1'));
        $this->assertStringContainsString('India (DNECO Labs Private Limited, Registered Office', ChatAssistantService::officesText());
    }

    public function test_chat_assistant_knows_the_offices(): void
    {
        Setting::set('office_canada_address', '100 King St W, Toronto, ON', 'contact');
        Setting::set('office_india_visible', '1', 'contact');

        $text = ChatAssistantService::officesText();

        $this->assertStringContainsString('Canada (DNE Technology Consultants INC., Office: 100 King St W, Toronto, ON)', $text);
        $this->assertStringContainsString('India (DNECO Labs Private Limited, Registered Office', $text);
        $this->assertLessThan(strpos($text, 'India'), strpos($text, 'Canada'));
        $this->assertStringNotContainsString('Chicago', $text);
    }
}
