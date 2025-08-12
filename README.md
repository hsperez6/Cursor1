# 🍺 Bar Tab Tracker

A comprehensive web application to track your bar tab, monitor drink timing, and calculate blood alcohol content (BAC) based on your personal characteristics.

## ✨ Features

- **📊 Tab Management**: Track all your drinks and total spending
- **⏱️ Stopwatch**: Monitor time between drink orders
- **🧪 BAC Calculator**: Real-time blood alcohol content calculation using the Widmark formula
- **👥 Multi-User Support**: Track multiple users drinking simultaneously
- **👤 Personal Profile**: Store your weight, height, and sex for accurate BAC calculations
- **🍷 Drink Database**: Add drinks with detailed information (name, type, alcohol %, volume, price)
- **⚡ Quick Add**: Add another of the same drink with a single click
- **📱 Responsive Design**: Modern, mobile-friendly interface with Tailwind CSS
- **💾 Persistent Storage**: SQLite database to save all your data

## 🚀 Quick Start

### Prerequisites
- Node.js (version 14 or higher)
- npm or yarn

### Installation

1. **Clone or download the project**
   ```bash
   # If you have git installed
   git clone <repository-url>
   cd bar-tab-tracker
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

### Development Mode
For development with auto-restart:
```bash
npm run dev
```

## 🏗️ Architecture

- **Backend**: Express.js server with SQLite database
- **Frontend**: Vanilla JavaScript with Tailwind CSS
- **Database**: SQLite with three main tables:
  - `users`: Personal information for BAC calculations
  - `drinks`: Drink orders and details
  - `sessions`: Drinking session tracking

## 📖 Usage

### 1. Set Up Users
- **Add Users**: Click "+ Add User" to create new user profiles
- **User Selection**: Use the dropdown to switch between active users
- **Profile Management**: Each user can have their own weight, height, and sex for accurate BAC calculations
- **Delete Users**: Remove users and their drink history (only if multiple users exist)

### 2. Start Tracking
- Use the stopwatch to track your drinking session
- Click "Start" when you begin, "Stop" to pause, and "Reset" to clear

### 3. Add Drinks
- Fill in drink details (name, type, alcohol percentage, volume (in ounces), price)
- The form auto-fills common drink types for convenience
- Click "Add Drink" to record your order
- **Quick Add**: After adding a drink, use the "+ Add Another" button to quickly add the same drink again

### 4. Monitor Your BAC
- View real-time blood alcohol content
- Track time since your first drink
- Monitor total alcohol consumed

## 🧮 BAC Calculation

The app uses the **Widmark formula** to calculate blood alcohol content:

```
BAC = (Alcohol consumed / (Body water × Widmark factor)) - (Metabolism rate × Time)
```

- **Body water** is calculated using the Watson formula
- **Widmark factor** varies by sex (0.68 for males, 0.55 for females)
- **Metabolism rate** is typically 0.015% per hour

## 🎨 Features in Detail

### Stopwatch
- Start/stop/reset functionality
- Real-time display in HH:MM:SS format
- Visual feedback with button states

### Drink Management
- Comprehensive drink information tracking
- Preset drink types with common values (volumes in ounces)
- Price tracking for budget management
- Timestamp recording for each order

### BAC Monitoring
- Real-time updates every minute
- Color-coded BAC levels:
  - 🟢 Green: Below 0.05%
  - 🟠 Orange: 0.05% - 0.08%
  - 🔴 Red: Above 0.08% (legal limit in most states)
- Time tracking since first drink

## 🔧 API Endpoints

- `GET /api/users` - Get all users
- `GET /api/users/:userId` - Get user profile
- `POST /api/users` - Create/update user profile
- `DELETE /api/users/:userId` - Delete user and all their drinks
- `GET /api/drinks/:userId` - Get user's drinks
- `POST /api/drinks` - Add new drink
- `GET /api/tab/:userId` - Get total tab amount
- `POST /api/sessions` - Start new drinking session

## 🎯 Safety Features

- **BAC Warnings**: Visual indicators for dangerous alcohol levels
- **Time Tracking**: Monitor drinking pace
- **Session Management**: Track drinking sessions
- **Responsible Drinking**: Educational BAC information

## 📱 Responsive Design

- Mobile-first approach
- Glass morphism UI elements
- Smooth animations and transitions
- Touch-friendly interface

## 🛠️ Customization

### Adding New Drink Types
Edit the `presetDrinks` object in `script.js`:
```javascript
const presetDrinks = {
    'your-drink': { alcohol: 8.0, volume: 250, price: 12.00 }
};
```

### Modifying BAC Calculation
Adjust the `calculateBAC` method in the `BarTabTracker` class for different formulas.

## 🚨 Important Notes

- **This app is for educational and tracking purposes only**
- **BAC calculations are estimates and may not be 100% accurate**
- **Always drink responsibly and never drive under the influence**
- **Consult local laws regarding alcohol consumption**

## 🤝 Contributing

Feel free to submit issues, feature requests, or pull requests to improve the application.

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

If you encounter any issues or have questions, please check the console for error messages or create an issue in the repository.

---

**Remember: Drink responsibly and never drink and drive! 🚗💨**
