import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CLIENT_VERSION } from '@apollo29/workflow-client';
import { changeDemoPerson, DEMO_PEOPLE, demoPerson } from './demo-person';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'demo-root',
  templateUrl: './app.html',
})
export class App {
  protected readonly clientVersion = CLIENT_VERSION;
  protected readonly people = DEMO_PEOPLE;
  protected readonly person = demoPerson();
  protected readonly changePerson = changeDemoPerson;
}
