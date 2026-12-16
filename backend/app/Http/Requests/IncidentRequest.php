<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class IncidentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title'             => ['required', 'string', 'max:255'],
            'description'       => ['nullable', 'string'],
            'severity'          => ['required', 'string', 'in:low,medium,high,critical'],
            'security_event_id' => ['nullable', 'integer', 'exists:security_events,id'],
            'assigned_to'       => ['nullable', 'integer', 'exists:users,id'],
            'detected_at'       => ['required', 'date'],
        ];
    }
}
