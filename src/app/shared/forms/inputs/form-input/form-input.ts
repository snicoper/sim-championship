/* eslint-disable  @typescript-eslint/no-empty-function */
import { Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { FieldError } from '../../errors/field-error/field-error';
import { FormIconPosition } from '../../form-icon-position.enum';
import { FormState } from '../../form-state.model';
import { FormInputType } from './form-input.type';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'vrm-form-input',
  imports: [
    FormsModule,
    MatFormFieldModule,
    TranslatePipe,
    MatInputModule,
    MatIcon,
    MatProgressSpinnerModule,
    FieldError,
  ],
  templateUrl: './form-input.html',
  styleUrl: './form-input.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormInput),
      multi: true,
    },
  ],
})
export class FormInput implements ControlValueAccessor {
  readonly formState = input.required<FormState>();
  readonly fieldName = input.required<string>();
  readonly labelKey = input.required<string>();

  readonly readonly = input(false);
  readonly formInputType = input(FormInputType.Text);
  readonly icon = input('');
  readonly formIconPosition = input(FormIconPosition.prefix);
  readonly hintKey = input('');
  readonly isLoading = input(false);

  protected readonly value = signal('');
  protected readonly isDisabled = signal(false);
  protected readonly iconPositions = FormIconPosition;

  private static nextId = 0;
  protected readonly id = `input-field-${(FormInput.nextId += 1)}`;

  private onChange: (value: string) => void = () => {};
  private onTouch: () => void = () => {};

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouch = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  onChangeValue(value: string): void {
    this.value.set(value);
    this.onChange(value);
    this.onTouch();
  }
}
