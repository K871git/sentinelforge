<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class InvestigationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'activity_type' => ['required', 'string', 'max:50'],
            'notes'         => ['nullable', 'string'],
            'findings'      => ['nullable', 'string'],
            'status'        => ['nullable', 'string', 'in:in_progress,completed,on_hold'],
        ];
    }
}
