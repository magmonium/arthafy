import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';

@Component({
  selector: 'arthafy-user-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div>{{ name() }} — {{ total() }}</div>`,
  styles: `
    :host
      display: block
      width: 100%
  `,
})
export class UserComponent {
  readonly companyId = input.required<string>();
  readonly nameChanged = input<string>();
  readonly total = input<number>();
  readonly picked = output<string>();
}
