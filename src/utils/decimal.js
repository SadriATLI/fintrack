const { Prisma } = require('@prisma/client');

const { Decimal } = Prisma;

function toDecimal(value) {
  if (value instanceof Decimal) {
    return value;
  }

  return new Decimal(value);
}

function decimalToString(value) {
  if (!value) {
    return '0';
  }

  if (value instanceof Decimal) {
    return value.toString();
  }

  return new Decimal(value).toString();
}

module.exports = {
  toDecimal,
  decimalToString,
};
