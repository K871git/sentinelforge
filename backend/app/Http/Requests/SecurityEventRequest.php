<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SecurityEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'event_type'  => ['required', 'string', 'max:100'],
            'severity'    => ['required', 'string', 'in:low,medium,high,critical'],
            'source'      => ['required', 'string', 'max:100'],
            'action'      => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'ip_address'  => ['nullable', 'ip'],
            'user_agent'  => ['nullable', 'string'],
            'metadata'    => ['nullable', 'array'],
            'occured_at'  => ['required', 'date'],
        ];
    }
}
