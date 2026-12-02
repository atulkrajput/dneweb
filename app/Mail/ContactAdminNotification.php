<?php

namespace App\Mail;

use App\Models\Contact;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;

class ContactAdminNotification extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Contact $contact) {}

    /**
     * Email the team about a new lead: to/cc from config('mail.lead_notifications').
     */
    public static function sendToTeam(Contact $contact): void
    {
        $config = config('mail.lead_notifications');

        Mail::to($config['to'])->cc($config['cc'] ?? [])->send(new self($contact));
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New Contact Form Submission — ' . $this->contact->full_name,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.contact-admin-notification',
            with: [
                'contact' => $this->contact,
            ],
        );
    }
}
