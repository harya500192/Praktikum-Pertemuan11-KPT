const Marketplace = artifacts.require("Marketplace");
const Token = artifacts.require("Token");
const Exchange = artifacts.require("Exchange");

module.exports = function (deployer) {
  deployer.deploy(Marketplace);
  deployer.deploy(Token, 1000000).then(function() {
    return deployer.deploy(Exchange, Token.address).then(function() {
      return Token.deployed().then(function(token) {
        return Exchange.deployed().then(function(exchange) {
          // Transfer some tokens to exchange for liquidity
          return token.transfer(exchange.address, 100000);
        });
      });
    });
  });
};