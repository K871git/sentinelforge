<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class IncidentUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status'      => ['required', 'string', 'in:open,investigating,resolved,closed'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'resolved_at' => ['nullable', 'date'],
        ];
    }
}
