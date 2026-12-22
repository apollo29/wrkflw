{{-- Einmal im <head>. `data-turbo-track`/`data-navigate-track`: Nach einem Update lädt die Navigation die ganze Seite. --}}
@props(['nonce' => null, 'messages' => null, 'locale' => null, 'uploadUrl' => null, 'fileUrl' => null])
@inject('wrkflw', 'WorkflowEngine\Laravel\View\Frontend')
@php($nonce ??= $wrkflw->nonce())
<meta name="wrkflw-config" content="{{ $wrkflw->config($messages, $locale, $uploadUrl, $fileUrl) }}">
<script type="module" src="{{ $wrkflw->script() }}" data-turbo-track="reload" data-navigate-track @if ($nonce) nonce="{{ $nonce }}" @endif></script>
