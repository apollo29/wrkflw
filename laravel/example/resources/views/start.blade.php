@extends('layout')
@section('inhalt')
    <form method="post" action="/spesen">
        @csrf
        <button>Neue Spesen</button>
    </form>
@endsection
