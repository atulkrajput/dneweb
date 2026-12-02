<?php

namespace Tests\Feature;

use App\Mail\ContactAdminNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class LeadNotificationEmailTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_lead_email_goes_to_dharni_with_atul_and_support_in_cc(): void
    {
        Mail::fake();
        config(['services.recaptcha.secret_key' => null]);

        $this->post('/contact', [
            'full_name' => 'Jane Doe', 'email' => 'jane@example.com', 'inquiry_type' => 'web-mobile', 'message' => 'Hello',
        ])->assertSessionHasNoErrors();

        Mail::assertSent(ContactAdminNotification::class, fn ($m) => $m->hasTo('dharni@dneco.io')
            && $m->hasCc('atul@dneco.io')
            && $m->hasCc('support@dneco.io')
            && !$m->hasTo('letsbuild@dneco.io'));
    }
}
