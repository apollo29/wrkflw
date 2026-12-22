@props(['approvalId'])
@inject('wrkflw', 'WorkflowEngine\Laravel\View\Frontend')
<wf-approval approval-id="{{ $approvalId }}" {{ $wrkflw->attributes($attributes) }}></wf-approval>
