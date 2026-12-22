@props(['instanceId', 'formUrl' => null])
@inject('wrkflw', 'WorkflowEngine\Laravel\View\Frontend')
@php($formUrl ??= $wrkflw->formUrl($instanceId))
<wf-runner instance-id="{{ $instanceId }}" {{ $wrkflw->attributes($attributes) }}></wf-runner>
@if ($formUrl !== null)
<noscript><p><a href="{{ $formUrl }}">{{ $wrkflw->message('form.withoutScript') }}</a></p></noscript>
@endif
