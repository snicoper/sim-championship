import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import RegexUtils from '../../../core/utils/regex.utils';

/** Validación de slug. */
export const slugValidator = (): ValidatorFn => {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string | null | undefined;

    if (!value) {
      return null;
    }

    const isValid = RegexUtils.slug.test(value);

    return isValid ? null : { slug: true };
  };
};
