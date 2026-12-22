@inject('wrkflw', 'WorkflowEngine\Laravel\View\Frontend')
@can('wrkflw.admin')
<wf-admin-nav {{ $wrkflw->attributes($attributes) }}></wf-admin-nav>
@endcan
