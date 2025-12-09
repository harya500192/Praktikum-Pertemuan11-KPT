import React, { Component } from 'react';
import Web3 from 'web3';
import Token from '../abis/Token.json';
import Exchange from '../abis/Exchange.json';
import logo from '../logo.png';
import './App.css';

class App extends Component {

  async componentWillMount() {
    await this.loadWeb3();
    await this.loadBlockchainData();
  }

  async loadWeb3() {
    if (window.ethereum) {
      window.web3 = new Web3(window.ethereum);
      await window.ethereum.enable();
    } else if (window.web3) {
      window.web3 = new Web3(window.web3.currentProvider);
    } else {
      window.alert('Non-Ethereum browser detected. You should consider trying MetaMask!');
    }
  }

  async loadBlockchainData() {
    const web3 = window.web3;
    const accounts = await web3.eth.getAccounts();
    this.setState({ account: accounts[0] });

    const ethBalance = await web3.eth.getBalance(this.state.account);
    this.setState({ ethBalance });

    // Load Token
    const networkId = await web3.eth.net.getId();
    const tokenData = Token.networks[networkId];
    if (tokenData) {
      const token = new web3.eth.Contract(Token.abi, tokenData.address);
      this.setState({ token });
      let tokenBalance = await token.methods.balanceOf(this.state.account).call();
      this.setState({ tokenBalance: tokenBalance.toString() });
    } else {
      window.alert('Token contract not deployed to detected network.');
    }

    // Load Exchange
    const exchangeData = Exchange.networks[networkId];
    if (exchangeData) {
      const exchange = new web3.eth.Contract(Exchange.abi, exchangeData.address);
      this.setState({ exchange });
    } else {
      window.alert('Exchange contract not deployed to detected network.');
    }

    this.setState({ loading: false });
  }

  buyTokens = (etherAmount) => {
    this.setState({ loading: true });
    this.state.exchange.methods.buyTokens().send({ value: etherAmount, from: this.state.account }).on('transactionHash', (hash) => {
      this.setState({ loading: false });
    });
  }

  sellTokens = (tokenAmount) => {
    this.setState({ loading: true });
    this.state.token.methods.approve(this.state.exchange.address, tokenAmount).send({ from: this.state.account }).on('transactionHash', (hash) => {
      this.state.exchange.methods.sellTokens(tokenAmount).send({ from: this.state.account }).on('transactionHash', (hash) => {
        this.setState({ loading: false });
      });
    });
  }

  constructor(props) {
    super(props);
    this.state = {
      account: '',
      token: {},
      exchange: {},
      ethBalance: '0',
      tokenBalance: '0',
      loading: true
    };
  }

  render() {
    let content;
    if (this.state.loading) {
      content = <p id="loader" className="text-center">Loading...</p>;
    } else {
      content = <Main
        ethBalance={this.state.ethBalance}
        tokenBalance={this.state.tokenBalance}
        buyTokens={this.buyTokens}
        sellTokens={this.sellTokens}
      />;
    }

    return (
      <div>
        <nav className="navbar navbar-dark fixed-top bg-dark flex-md-nowrap p-0 shadow">
          <a
            className="navbar-brand col-sm-3 col-md-2 mr-0"
            href="http://www.dappuniversity.com/bootcamp"
            target="_blank"
            rel="noopener noreferrer"
          >
            MPT Exchange
          </a>
          <ul className="navbar-nav px-3">
            <li className="nav-item text-nowrap d-none d-sm-none d-sm-block">
              <small className="text-secondary">
                <small id="account">{this.state.account}</small>
              </small>
            </li>
          </ul>
        </nav>
        <div className="container-fluid mt-5">
          <div className="row">
            <main role="main" className="col-lg-12 d-flex text-center">
              <div className="content mr-auto ml-auto">
                {content}
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }
}

class Main extends Component {

  constructor(props) {
    super(props);
    this.state = {
      output: '0'
    };
  }

  render() {
    return (
      <div id="content">
        <div className="card mb-4">
          <div className="card-header">
            <h4>Exchange</h4>
          </div>
          <div className="card-body">
            <form className="mb-3" onSubmit={(event) => {
              event.preventDefault();
              let etherAmount;
              etherAmount = this.input.value.toString();
              etherAmount = window.web3.utils.toWei(etherAmount, 'Ether');
              this.props.buyTokens(etherAmount);
            }}>
              <div>
                <label className="float-left"><b>Input</b></label>
                <span className="float-right text-muted">
                  Balance: {window.web3.utils.fromWei(this.props.ethBalance, 'Ether')}
                </span>
              </div>
              <div className="input-group mb-4">
                <input
                  type="text"
                  onChange={(event) => {
                    const etherAmount = this.input.value.toString();
                    this.setState({
                      output: etherAmount * 1
                    });
                  }}
                  ref={(input) => { this.input = input }}
                  className="form-control form-control-lg"
                  placeholder="0"
                  required />
                <div className="input-group-append">
                  <div className="input-group-text">
                    ETH
                  </div>
                </div>
              </div>
              <div>
                <label className="float-left"><b>Output</b></label>
                <span className="float-right text-muted">
                  Balance: {window.web3.utils.fromWei(this.props.tokenBalance, 'Ether')}
                </span>
              </div>
              <div className="input-group mb-2">
                <input
                  type="text"
                  className="form-control form-control-lg"
                  placeholder="0"
                  value={this.state.output}
                  disabled />
                <div className="input-group-append">
                  <div className="input-group-text">
                    MPT
                  </div>
                </div>
              </div>
              <div className="mb-5">
                <span className="float-left text-muted">Exchange Rate</span>
                <span className="float-right text-muted">1 ETH = 1 MPT</span>
              </div>
              <button type="submit" className="btn btn-primary btn-block btn-lg">SWAP</button>
            </form>
            <div className="card mb-4">
              <div className="card-body">
                <form className="mb-3" onSubmit={(event) => {
                  event.preventDefault();
                  let tokenAmount;
                  tokenAmount = this.inputSell.value.toString();
                  this.props.sellTokens(tokenAmount);
                }}>
                  <div>
                    <label className="float-left"><b>Input</b></label>
                    <span className="float-right text-muted">
                      Balance: {window.web3.utils.fromWei(this.props.tokenBalance, 'Ether')}
                    </span>
                  </div>
                  <div className="input-group mb-4">
                    <input
                      type="text"
                      onChange={(event) => {
                        const tokenAmount = this.inputSell.value.toString();
                        this.setState({
                          outputSell: tokenAmount / 1
                        });
                      }}
                      ref={(input) => { this.inputSell = input }}
                      className="form-control form-control-lg"
                      placeholder="0"
                      required />
                    <div className="input-group-append">
                      <div className="input-group-text">
                        MPT
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="float-left"><b>Output</b></label>
                    <span className="float-right text-muted">
                      Balance: {window.web3.utils.fromWei(this.props.ethBalance, 'Ether')}
                    </span>
                  </div>
                  <div className="input-group mb-2">
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      placeholder="0"
                      value={this.state.outputSell}
                      disabled />
                    <div className="input-group-append">
                      <div className="input-group-text">
                        ETH
                      </div>
                    </div>
                  </div>
                  <div className="mb-5">
                    <span className="float-left text-muted">Exchange Rate</span>
                    <span className="float-right text-muted">1 MPT = 1 ETH</span>
                  </div>
                  <button type="submit" className="btn btn-primary btn-block btn-lg">SWAP</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default App;
